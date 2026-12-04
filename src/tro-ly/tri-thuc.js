/**
 * BỘ THAM SỐ TRI THỨC CỦA TRỢ LÝ HỎI ĐÁP (P148)
 * ============================================================================
 *
 * Mỗi chủ đề gồm:
 *   id    — mã chủ đề (không dấu, gạch nối)
 *   hoi   — câu hỏi tiêu biểu, hiện thành nút gợi ý cho bà con bấm
 *   tu    — cụm từ nhận diện. Viết có dấu hay không dấu đều được (bộ máy tự bỏ
 *           dấu). Cụm nhiều chữ tự nặng điểm hơn; muốn chỉnh thì viết [cụm, điểm].
 *   tru   — cụm từ làm GIẢM điểm (câu có cụm này thì nhiều khả năng hỏi chủ đề khác)
 *   mau   — vài cách hỏi thường gặp; càng nhiều cách hỏi, trợ lý càng hiểu rộng
 *   dap   — câu trả lời (Markdown). Có thể là hàm nhận câu đã chuẩn hoá
 *   link  — nút mở trang / gọi điện hiện dưới câu trả lời
 *   them  — chủ đề liên quan, hiện thành nút "hỏi tiếp"
 *   uuTien  — tình huống nguy hiểm: đủ điểm là thắng, không so với chủ đề khác
 *   batBuoc — hàm phát hiện đặc biệt (mã tra cứu, mã PIN trong câu…), chạy trước chấm điểm
 *   hoiEn / dapEn — bản tiếng Anh cho người nước ngoài (chỉ các chủ đề chính)
 *
 * ⚠️ LUẬT KHI SỬA TỆP NÀY — trợ lý của cơ quan công an nói sai mà nói chắc thì
 *    bà con làm theo, hậu quả đổ lên người dân:
 *   1. CHỈ mô tả thứ trang web THẬT SỰ có. Đổi tính năng nào thì sửa câu trả lời
 *      tương ứng — kiểm thử server/tests/tro-ly-hoi-dap.test.js canh một số chỗ
 *      dễ lệch (số ảnh tối đa, hạn bổ sung, giới hạn tin ẩn danh…).
 *   2. KHÔNG ghi mức phạt, lệ phí, thời hạn giải quyết, điều luật cụ thể mà
 *      không có nguồn chính thức kèm theo. Thủ tục hành chính chỉ hướng dẫn KÊNH
 *      (Cổng dịch vụ công, VNeID, trụ sở, trực ban), không liệt kê giấy tờ.
 *   3. KHÔNG ghi thời hạn xử lý từng nhóm: người vận hành đã quyết định đó là
 *      việc nội bộ của cơ quan (P131 — bỏ khỏi phiếu và video hướng dẫn).
 *   4. KHÔNG mô tả chi tiết cách chống tin rác chạy bên trong (ngưỡng khoá,
 *      cách đếm): tệp này nằm nguyên văn trong mã trang web, ai cũng đọc được,
 *      kẻ phá chỉ cần đọc là biết lách. Chỉ nói những gì giao diện đã hiện.
 *   5. KHÔNG gõ thẳng tên đơn vị, số điện thoại, địa chỉ: lấy từ tham số DV
 *      (src/utils/constants.ts — UNIT). Bàn giao cho đơn vị khác chỉ sửa một nơi.
 *   6. KHÔNG nhắc ngưỡng che số của bản đồ (người vận hành yêu cầu bỏ ở trang
 *      người dân — P146).
 * ============================================================================
 */

/** Số điện thoại -> đường dẫn gọi: bỏ khoảng trắng, dấu chấm ("0xxx xxx xxx" -> "tel:0xxxxxxxxx") */
const goi = (so) => `tel:${String(so).replace(/[^\d+]/g, '')}`;

/* Đường dẫn trang — khớp NAV_LINKS (src/utils/constants.ts) và App.tsx */
const TRANG = {
  chu: '/',
  gui: '/gui-y-kien',
  traCuu: '/tra-cuu',
  tinTuc: '/tin-tuc',
  banDo: '/ban-do',
  diemDen: '/diem-den',
  gioiThieu: '/gioi-thieu',
  baoMat: '/chinh-sach-bao-mat',
};

const DICH_VU_CONG = 'https://dichvucong.gov.vn';
/* P153: không dẫn bà con sang trang khí tượng bên ngoài — người vận hành bấm nút cũ
   (https://nchmf.gov.vn/) thì bị đưa sang một trang cờ bạc; trang ngoài có thể bị chiếm
   mà web không kiểm được. Câu trả lời chỉ nói tên cơ quan ra bản tin chính thức. */

/** Mã tra cứu: 6 ký tự chữ HOA + số, có cả chữ lẫn số (chữ thường bà con gõ cũng nhận) */
const MA_TRA_CUU = /(?:^|[^A-Za-z0-9])([A-Za-z0-9]{6})(?![A-Za-z0-9])/g;
function timMaTraCuu(goc) {
  for (const m of String(goc).matchAll(MA_TRA_CUU)) {
    const w = m[1];
    if (/[A-Za-z]/.test(w) && /\d/.test(w)) return w.toUpperCase();
  }
  return null;
}

/**
 * Dựng bộ tri thức theo thông tin đơn vị.
 * @param {object} DV — UNIT của src/utils/constants.ts, cộng `gioLamViec` / `gioLamViecEn` (chữ trang Giới thiệu)
 * @param {() => object | null} [layDuLieu] — dữ liệu công khai các trang đang hiện (P152), gọi lúc
 *   trả lời; vắng / lỗi thì trả lời như khi không có dữ liệu. Hàm không nhận câu hỏi.
 */
export function taoTriThuc(DV, layDuLieu) {
  const ten = DV.name;
  const tenNgan = DV.shortName || DV.name;
  const phuong = DV.communeName;
  const trucBan = DV.hotline;
  const coKhuPho = Array.isArray(DV.khuPho) && DV.khuPho.length > 0;

  const GOI_113 = { nhan: 'Gọi 113', nhanEn: 'Call 113', duong: 'tel:113' };
  const GOI_TRUC_BAN = { nhan: `Gọi trực ban ${trucBan}`, nhanEn: `Call the duty desk ${trucBan}`, duong: goi(trucBan) };
  const MO_GUI = { nhan: 'Mở trang Gửi ý kiến', nhanEn: 'Open "Submit report"', duong: TRANG.gui };
  const MO_TRA_CUU = { nhan: 'Mở trang Tra cứu', nhanEn: 'Open "Track"', duong: TRANG.traCuu };

  /* Đang nguy hiểm: cháy, mắc kẹt -> 114 trước; người bị thương, ngất -> 115 trước; còn lại 113.
     So bằng ngu.co (cùng quy tắc dấu với bộ máy): "đang chạy" không phải "đang cháy". */
  const CUM_CHAY = ['cháy', 'hoả hoạn', 'hỏa hoạn', 'bình gas', 'rò rỉ gas', 'mùi gas', 'khói lửa', 'khói mù mịt', 'mắc kẹt', 'bị kẹt',
    'kẹt bên trong', 'rơi xuống kênh', 'rơi xuống sông', 'rơi xuống ao', 'rơi xuống hồ', 'rơi xuống nước', 'ngã xuống sông', 'ngã xuống kênh', 'đang chìm', 'sập nhà', 'nhà sập', 'sập tường', 'đè lên người', 'tiếng nổ', 'chập điện', 'fire'];
  const CUM_Y_TE = ['ngất xỉu', 'bất tỉnh', 'chảy máu', 'điện giật', 'đuối nước', 'chết đuối', 'tai nạn', 'bị thương', 'co giật',
    'không thở', 'ngừng thở', 'không dậy được', 'không đứng dậy được', 'nằm bất động', 'không cử động', 'không tỉnh', 'đột quỵ', 'lên cơn', 'ngộ độc', 'rắn cắn', 'té lầu', 'ngã từ trên cao', 'hurt', 'unconscious', 'bleeding'];

  /* Địa danh quanh vùng bà con hay nhắc khi việc xảy ra NGOÀI địa bàn ("việc ở Thủ Đức
     có báo đây được không"). Bỏ mọi tên trùng tên của chính đơn vị: dùng bộ tri thức
     cho đơn vị khác thì tên nơi đó không bị coi là "nơi khác". Tên dễ trùng chữ thường
     ("dĩ an" ~ "đi an toàn", "hải phòng" ~ "hai phòng") chỉ nhận khi gõ đúng dấu (!). */
  const khongDau = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const tenCuaDonVi = [DV.name, DV.shortName, DV.communeName, DV.province, DV.address, ...(DV.khuPho ?? []), ...(DV.diaDanhCu ?? [])]
    .filter(Boolean).map(khongDau);
  const DIA_DANH_KHAC = ['thủ đức', 'bình thạnh', 'gò vấp', 'tân bình', 'tân phú', 'phú nhuận', 'bình tân', 'nhà bè', 'củ chi', 'hóc môn',
    'bình chánh', 'quận 1', 'quận 3', 'quận 4', 'quận 5', 'quận 6', 'quận 7', 'quận 8', 'quận 10', 'quận 11', 'quận 12', '!dĩ an', 'thuận an',
    'bến cát', 'tân uyên', 'bàu bàng', 'dầu tiếng', 'phú giáo', 'vũng tàu', 'bà rịa', 'biên hoà', 'biên hòa', 'đồng nai', 'long an', 'tây ninh',
    'bình phước', 'hà nội', 'đà nẵng', 'cần thơ', '!hải phòng']
    .filter((x) => !tenCuaDonVi.some((t) => t.includes(khongDau(x.replace(/^!/, '')))));
  const loaiNguyHiem = (ngu) => (ngu.co(...CUM_CHAY) ? 'chay' : ngu.co(...CUM_Y_TE) ? 'yTe' : 'canhSat');

  /* ===================================================================== */
  /* DỮ LIỆU CÔNG KHAI CÁC TRANG ĐANG HIỆN (P152)                           */
  /* ===================================================================== */
  /* layDuLieu() trả dữ liệu đã kiểm dạng ở src/utils/duLieuTroLy.ts. Ở đây vẫn kiểm lại kiểu
     từng ô: vắng, sai kiểu, hàm lỗi -> trả lời y như khi không có dữ liệu, không lọt
     "undefined" vào câu trả lời của công an. */
  const laChu = (x) => typeof x === 'string' && x.trim() !== '';
  const laSo = (x) => Number.isSafeInteger(x) && x >= 0;
  const laDoiTuong = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
  function duLieu() {
    if (typeof layDuLieu !== 'function') return {};
    try {
      const d = layDuLieu();
      return laDoiTuong(d) ? d : {};
    } catch {
      return {};
    }
  }
  /** Danh sách trong dữ liệu, chỉ giữ phần tử đúng dạng; không phải mảng -> null */
  const dsHopLe = (ds, hopLe) => (Array.isArray(ds) ? ds.filter((x) => laDoiTuong(x) && hopLe(x)) : null);

  /**
   * Chữ trong dữ liệu (tên tuyến, tiêu đề tin, họ tên… do người nhập) -> Markdown CHỈ LÀ CHỮ:
   * gộp xuống dòng, thoát mọi dấu câu ASCII (CommonMark: "\" đứng trước dấu câu ASCII thì dấu
   * đó là chữ thường). Không liên kết, ảnh, thẻ HTML, tiêu đề, mã nào lọt ra được — tài khoản
   * cán bộ bị chiếm cũng không biến được chatbox của công an thành chỗ phát đường dẫn lừa đảo.
   * Nút bấm không đi qua đây: nút do tri thức dựng, nút gọi chỉ nhận chữ số.
   */
  const md = (x) => String(x).replace(/\s+/g, ' ').trim().replace(/[!-\/:-@[-`{-~]/g, '\\$&');
  const so = (n) => n.toLocaleString('vi-VN');
  /** Giờ do utils/duBaoMua.ts viết ("15:10 hôm nay") -> tiếng Anh */
  const gioEn = (s) => s.replace(/hôm nay/g, 'today').replace(/ngày mai/g, 'tomorrow').replace(/hôm qua/g, 'yesterday')
    .replace(/ngày (\d{2}\/\d{2})/g, '$1');
  /** Ghép câu tĩnh với phần dữ liệu: không có dữ liệu thì y nguyên câu tĩnh */
  const kem = (truoc, sau) => (truoc && sau ? `${truoc}\n\n${sau}` : truoc || sau);
  /** Nút gọi: chỉ chữ số và dấu + đầu, đủ dài; lạ thì không có nút */
  const telCua = (so) => {
    const t = String(so).replace(/[^\d+]/g, '');
    return /^\+?\d{3,15}$/.test(t) ? `tel:${t}` : null;
  };
  /** Tên khu phố bà con nhắc trong câu: khớp trọn chữ (bỏ dấu), tên dài nhất thắng — hỏi
      "Tương Bình Hiệp" không bị hiểu là "Bình Hiệp" */
  const chuanTen = (x) => ` ${khongDau(x).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  /* Máy chủ trả tên kèm tiền tố ("Khu phố Chánh Lộc" — wards.name), bà con gõ tên riêng
     ("Chánh Lộc"), danh sách gốc DV.khuPho cũng là tên riêng: so phần tên riêng. Tên riêng
     chỉ có số hay quá ngắn ("Khu phố 3", "Ấp Bắc") thì giữ tiền tố — không thì chữ "3",
     chữ "bắc" nào trong câu cũng thành tên khu phố. */
  const TIEN_TO_KHU_PHO = /^ (khu pho|kp|to dan pho|ap|thon) (?=\S)/;
  const tenRieng = (x) => {
    const k = chuanTen(x);
    const r = k.replace(TIEN_TO_KHU_PHO, ' ');
    return /[a-z]/.test(r) && r.trim().length >= 5 ? r : k;
  };
  const cungKhuPho = (a, b) => tenRieng(a) === tenRieng(b);
  /** Tên để hiện: "Chánh Lộc" -> "Khu phố Chánh Lộc"; tên đã có tiền tố giữ nguyên */
  const hienKhuPho = (x) => (TIEN_TO_KHU_PHO.test(chuanTen(x)) ? x : `Khu phố ${x}`);
  function khuPhoTrongCau(ngu, cacTen) {
    const cau = chuanTen(ngu.goc).replace(/ kp (?=\S)/g, ' khu pho ');
    let chon = null;
    let dai = 0;
    for (const t of cacTen) {
      for (const k of [chuanTen(t), tenRieng(t)]) {
        if (k.length > 2 && cau.includes(k) && k.length > dai) { chon = t; dai = k.length; }
      }
    }
    return chon;
  }

  /* ---- Đọc từng nguồn (null: chưa có) ---- */
  function docDuBao(d) {
    const b = d.duBao;
    if (!laDoiTuong(b) || ![0, 1, 2, 3].includes(b.muc) || !laChu(b.capNhat)) return null;
    return {
      muc: b.muc, cu: b.cu === true, capNhat: b.capNhat, dinhMua: laChu(b.dinhMua) ? b.dinhMua : null,
      duongNguyCo: dsHopLe(b.duongNguyCo, (x) => laChu(x.ten)) ?? [],
    };
  }
  const docDuongNgap = (d) => dsHopLe(d.duongNgap, (x) => laChu(x.ten) && typeof x.dangNgap === 'boolean');
  const docDiemDen = (d) => dsHopLe(d.diemDen, (x) => laChu(x.ten) && laSo(x.soVu) && laSo(x.soTuVong) && laSo(x.soBiThuong));
  function docBanDo(d) {
    const b = d.banDo;
    if (!laDoiTuong(b) || !laSo(b.ngay) || b.ngay === 0) return null;
    const diaBan = dsHopLe(b.diaBan, (x) => laChu(x.ten) && (x.tong === null || laSo(x.tong)));
    /* 0 tin cũng như chưa đủ dữ liệu: không đọc số nhỏ */
    return diaBan ? { ngay: b.ngay, diaBan: diaBan.map((x) => ({ ten: x.ten, tong: x.tong || null })) } : null;
  }
  const LOAI_TIN = ['an_ninh', 'canh_giac', 'thu_tuc', 'van_ban'];
  const TEN_LOAI_TIN = ['Tin an ninh', 'Cảnh giác', 'Hướng dẫn thủ tục', 'Văn bản mới'];
  const docTinTuc = (d) => dsHopLe(d.tinTuc, (x) => laChu(x.tieuDe) && laChu(x.ngay) && LOAI_TIN.includes(x.loai));
  function docThongKe(d) {
    const t = d.thongKe;
    return laDoiTuong(t) && ['tongYKien', 'yKienDaXuLy', 'luotTruyCap', 'ngayHoatDong'].every((k) => laSo(t[k])) ? t : null;
  }
  const docCanhSat = (d) => dsHopLe(d.canhSat, (x) => ['khuPho', 'hoTen', 'capBac', 'capBacEn', 'soDienThoai'].every((k) => laChu(x[k])));

  /* ---- Dự báo mưa, đường ngập (trang Điểm đen) ---- */
  const MUC_MUA = ['Bình thường', 'Theo dõi', 'Cảnh báo', 'Nguy hiểm'];
  const MUC_MUA_EN = ['Normal', 'Watch', 'Warning', 'Danger'];
  /* Cùng lời khuyên khung dự báo trên trang Điểm đen (utils/duBaoMua.ts — HIEN_MUC) */
  const KHUYEN_MUA = [
    'Không có mưa đáng kể trong 24 giờ tới.',
    'Có thể mưa vừa. Chỗ trũng có thể đọng nước khi mưa — đi chậm, quan sát mặt đường.',
    'Dự báo mưa to — các tuyến đường hay ngập có thể bị ngập. Hạn chế đi qua lúc mưa và ngay sau mưa.',
    'Dự báo mưa rất to — nguy cơ ngập sâu, diện rộng. Hạn chế ra đường khi mưa; không đi qua chỗ nước sâu hoặc chảy xiết; tránh xa dây điện, cột điện, trạm biến áp khi đường ngập.',
  ];
  const KHUYEN_MUA_EN = [
    'No significant rain expected in the next 24 hours.',
    'Moderate rain possible. Low spots may collect water — drive slowly and watch the road.',
    'Heavy rain expected — roads that often flood may flood. Avoid them during and right after the rain.',
    'Very heavy rain expected — deep, widespread flooding possible. Stay off the roads when it rains; do not cross deep or fast-flowing water; keep away from power lines, poles and transformers.',
  ];
  /** null: chưa có dự báo lẫn danh sách tuyến ngập — trả lời như cũ */
  function phanMua(en) {
    const d = duLieu();
    const db = docDuBao(d);
    const ngap = docDuongNgap(d);
    if (!db && !ngap) return null;
    const ra = [];
    const ds = [];
    if (db) {
      /* Mức chung Bình thường mà tuyến trũng đã có nguy cơ: trang chủ hiện dải Cảnh báo —
         chatbox không được mở đầu "không có mưa đáng kể" làm bà con lơ là */
      const loiKhuyen = db.muc === 0 && db.duongNguyCo.length
        ? (en ? 'Rain overall is light, but **some low-lying roads may still flood** (listed below) — avoid them while it rains.'
          : 'Mưa chung không lớn, nhưng **vài tuyến trũng vẫn có nguy cơ ngập** (kể bên dưới) — hạn chế đi qua lúc mưa.')
        : (en ? KHUYEN_MUA_EN[db.muc] : KHUYEN_MUA[db.muc]);
      ra.push(en
        ? `**24-hour rain forecast: ${MUC_MUA_EN[db.muc]}**${db.cu ? ' — the server could not refresh it, so it **may be out of date**' : ''}. ${loiKhuyen}`
        : `**Dự báo mưa 24 giờ tới: mức ${MUC_MUA[db.muc]}**${db.cu ? ' — máy chủ chưa làm mới được, số liệu **có thể đã cũ**' : ''}. ${loiKhuyen}`);
      if (db.dinhMua) ds.push(en ? `Heaviest rain: **${md(gioEn(db.dinhMua))}**` : `Mưa nhiều nhất: **${md(db.dinhMua)}**`);
    }
    if (ngap) {
      /* "Đang ngập" chỉ khi cán bộ đã xác nhận — dự báo không bao giờ thành "đang ngập" */
      const dang = ngap.filter((x) => x.dangNgap)
        .map((x) => `${md(x.ten)}${laChu(x.tuLuc) ? (en ? ` (confirmed at ${md(gioEn(x.tuLuc))})` : ` (xác nhận lúc ${md(x.tuLuc)})`) : ''}`);
      if (dang.length) ds.push(en ? `**Flooded now** (confirmed by officers): ${dang.join('; ')}` : `**Đang ngập** (cán bộ đã xác nhận): ${dang.join('; ')}`);
      else ds.push(en ? 'No road is currently confirmed as flooded by officers.' : 'Hiện chưa có tuyến nào được cán bộ xác nhận đang ngập.');
    }
    if (db?.duongNguyCo.length) {
      const nguyCo = db.duongNguyCo.map((x) => `${md(x.ten)}${laChu(x.khung) ? ` (${md(en ? gioEn(x.khung) : x.khung)})` : ''}`);
      ds.push(en ? `**Flood risk** in the forecast: ${nguyCo.join('; ')}` : `**Có nguy cơ ngập** theo dự báo: ${nguyCo.join('; ')}`);
    }
    if (ds.length) ra.push(ds.map((x) => `- ${x}`).join('\n'));
    ra.push(en
      ? `${db ? `Updated ${md(gioEn(db.capNhat))}. ` : ''}Levels: Normal · Watch · Warning · Danger; road by road on the **Điểm đen** page. Automatic forecasts can be wrong, especially for thunderstorms — the official bulletin comes from Vietnam's National Centre for Hydro-Meteorological Forecasting (on TV and radio).`
      : `${db ? `Cập nhật lúc ${md(db.capNhat)}. ` : ''}Bốn mức: Bình thường · Theo dõi · Cảnh báo · Nguy hiểm; từng tuyến xem ở trang **Điểm đen**. Dự báo tự động **có thể sai lệch**, nhất là mưa dông — bản tin chính thức là của Trung tâm Dự báo khí tượng thuỷ văn quốc gia (phát trên truyền hình, đài phát thanh).`);
    return ra.join('\n\n');
  }
  function phanBaoNgap() {
    const dang = (docDuongNgap(duLieu()) ?? []).filter((x) => x.dangNgap);
    if (!dang.length) return null;
    return `Lúc này cán bộ đã xác nhận **đang ngập**: ${dang.map((x) => `${md(x.ten)}${laChu(x.tuLuc) ? ` (xác nhận lúc ${md(x.tuLuc)})` : ''}`).join('; ')}.`;
  }

  /* ---- Điểm đen tai nạn ---- */
  function phanDiemDen() {
    const ds = docDiemDen(duLieu());
    if (!ds?.length) return null;
    const dau = ds.slice(0, 5);
    const vu = (x) => [`${so(x.soVu)} vụ`, ...(x.soTuVong ? [`${so(x.soTuVong)} người tử vong`] : []),
      ...(x.soBiThuong ? [`${so(x.soBiThuong)} người bị thương`] : [])].join(', ');
    return `Trang **Điểm đen** đang có ${so(ds.length)} điểm hay xảy ra tai nạn${ds.length > dau.length ? ` (dưới đây là ${dau.length} điểm đầu danh sách)` : ''}:
${dau.map((x) => `- **${md(x.ten)}**${laChu(x.diaBan) ? ` (${md(x.diaBan)})` : ''}: ${vu(x)}${laChu(x.kyThongKe) ? ` — ${md(x.kyThongKe)}` : ''}`).join('\n')}

Đi qua những nơi này **xin đi chậm và quan sát kỹ**. Phát hiện điểm nguy hiểm chưa có trong danh sách: **gửi ý kiến** để đơn vị bổ sung. Trang này còn có **dự báo mưa 24 giờ** và các tuyến đường hay ngập.`;
  }

  /* ---- Bản đồ an ninh: chỉ tổng số đã công bố (lớn hơn 0) từng khu phố. Không đọc số theo
     nhóm việc, không cộng thành tổng chung (khu chưa đủ dữ liệu không được cộng), không nhắc
     cách che số (luật 6). ---- */
  const NHIEU_TIN = 'Nhiều tin không có nghĩa là kém an toàn hơn — có khi chỉ là bà con ở đó báo nhiều hơn.';
  function phanBanDo(ngu, tinh) {
    const bd = docBanDo(duLieu());
    if (!bd) return tinh;
    const kp = khuPhoTrongCau(ngu, [...bd.diaBan.map((x) => x.ten), ...(DV.khuPho ?? [])]);
    if (kp) {
      const muc = bd.diaBan.find((x) => cungKhuPho(x.ten, kp));
      const duoi = 'Trang **Bản đồ** chỉ hiện tổng số tin theo khu phố — không hiện nội dung tin, không hiện ai đã báo.';
      if (muc?.tong) {
        /* "gộp mọi loại việc": câu hỏi hay kèm một loại ("bao nhiêu vụ trộm") — số trần dễ bị
           đọc thành số vụ của đúng loại đó */
        return `**${md(hienKhuPho(muc.ten))}**: **${so(muc.tong)}** tin bà con gửi trong ${so(bd.ngay)} ngày qua (gộp mọi loại việc, không chia theo loại tội phạm), theo số đã công bố trên trang **Bản đồ**. ${NHIEU_TIN}\n\n${duoi}`;
      }
      return `**${md(hienKhuPho(muc ? muc.ten : kp))}**: chưa đủ dữ liệu để công bố số — không có nghĩa là nơi đó không có việc gì.\n\n${duoi}`;
    }
    const nhieu = bd.diaBan.filter((x) => x.tong).sort((a, b) => b.tong - a.tong).slice(0, 5);
    if (!nhieu.length) return kem(`${so(bd.ngay)} ngày qua chưa khu phố nào đủ dữ liệu để công bố số.`, tinh);
    return kem(`Trang **Bản đồ** — ${so(bd.ngay)} ngày qua, những khu phố bà con gửi nhiều tin nhất:
${nhieu.map((x) => `- **${md(x.ten)}**: ${so(x.tong)} tin`).join('\n')}

${NHIEU_TIN} Hỏi kèm tên khu phố để xem riêng khu đó.`, tinh);
  }

  /* ---- Tin tức, số liệu trang chủ ---- */
  function phanTinTuc(chiCanhGiac) {
    const ds = (docTinTuc(duLieu()) ?? []).filter((t) => !chiCanhGiac || t.loai === 'canh_giac').slice(0, chiCanhGiac ? 3 : 5);
    if (!ds.length) return null;
    return `${chiCanhGiac ? 'Tin **Cảnh giác** mới nhất trên trang' : 'Tin mới nhất trên trang'}:
${ds.map((t) => `- **${md(t.tieuDe)}** (${md(t.ngay)}${chiCanhGiac ? '' : `, ${TEN_LOAI_TIN[LOAI_TIN.indexOf(t.loai)]}`})`).join('\n')}`;
  }
  function phanSoLieu() {
    const t = docThongKe(duLieu());
    /* Như khối số liệu trang chủ: chưa có ý kiến nào thì ẩn cả khối, ô nào bằng 0 thì bỏ ô đó */
    if (!t || t.tongYKien === 0) return null;
    const o = [[t.tongYKien, 'ý kiến đã tiếp nhận'], [t.yKienDaXuLy, 'ý kiến đã giải quyết'], [t.luotTruyCap, 'lượt bà con truy cập'],
      [t.ngayHoatDong, 'ngày phục vụ liên tục']].filter(([n]) => n > 0);
    return `Số liệu trang chủ lúc này: ${o.map(([n, nhan]) => `**${so(n)}** ${nhan}`).join(', ')}.`;
  }

  /* ---- Cảnh sát khu vực (danh bạ lãnh đạo nhập — P151, trang Giới thiệu đang hiện) ---- */
  const GIU_KIN = 'Gọi điện là cán bộ thấy **số máy** của bà con. Muốn **giữ kín** danh tính, bà con gửi tin ở mục **Gửi ý kiến** (gửi ẩn danh được).';
  const GIU_KIN_EN = 'Calling shows the officer your **phone number**. To stay anonymous, send a report on this website instead (anonymous reports are accepted).';
  function canhSatTheoCau(ngu) {
    const d = duLieu();
    const ds = docCanhSat(d);
    const kp = khuPhoTrongCau(ngu, [...(ds ?? []).map((x) => x.khuPho), ...(DV.khuPho ?? []), ...(docBanDo(d)?.diaBan ?? []).map((x) => x.ten)]);
    const nguoi = kp && ds ? ds.find((x) => cungKhuPho(x.khuPho, kp)) ?? null : null;
    return { ds: ds?.length ? ds : null, kp, nguoi };
  }
  function phanCanhSat(ngu, en) {
    const { ds, kp, nguoi } = canhSatTheoCau(ngu);
    const ai = (x) => `${md(en ? x.capBacEn : x.capBac)} ${md(x.hoTen)}`;
    if (nguoi) {
      return en
        ? `The neighbourhood police officer for **${md(nguoi.khuPho)}** is **${ai(nguoi)}** — **${md(nguoi.soDienThoai)}**.\n\n${GIU_KIN_EN}`
        : `Cảnh sát khu vực **${md(hienKhuPho(nguoi.khuPho))}**: **${ai(nguoi)}** — **${md(nguoi.soDienThoai)}**.\n\n${GIU_KIN}`;
    }
    if (ds && !kp) {
      const dau = ds.slice(0, 30);
      return en
        ? `Neighbourhood police officers (full list on the **About** page):\n${dau.map((x) => `- **${md(x.khuPho)}**: ${ai(x)} — ${md(x.soDienThoai)}`).join('\n')}\n\n${GIU_KIN_EN}`
        : `Cảnh sát khu vực từng khu phố (đủ danh bạ ở trang **Giới thiệu**):\n${dau.map((x) => `- **${md(x.khuPho)}**: ${ai(x)} — ${md(x.soDienThoai)}`).join('\n')}\n\nHỏi kèm tên khu phố để tôi chỉ đúng người. ${GIU_KIN}`;
    }
    /* Chưa có danh bạ, hoặc khu phố được hỏi chưa có người: không đoán tên ai */
    return en
      ? `I don't have ${kp ? `the neighbourhood police officer for **${md(kp)}**` : 'the neighbourhood police directory'} right now. Please check the **About** page or call the duty desk **${trucBan}**.\n\n${GIU_KIN_EN}`
      : `Chatbox **chưa có** ${kp ? `thông tin cảnh sát khu vực của **${md(hienKhuPho(kp))}**` : 'danh bạ cảnh sát khu vực'} lúc này — bà con xem trang **Giới thiệu** hoặc gọi trực ban **${trucBan}** để được chỉ đúng người phụ trách.\n\n${GIU_KIN}`;
  }
  function nutCanhSat(ngu) {
    const { nguoi } = canhSatTheoCau(ngu);
    const tel = nguoi ? telCua(nguoi.soDienThoai) : null;
    return [
      ...(tel ? [{ nhan: `Gọi ${nguoi.capBac} ${nguoi.hoTen}`, nhanEn: `Call ${nguoi.capBacEn} ${nguoi.hoTen}`, duong: tel }] : []),
      GOI_TRUC_BAN,
      { nhan: 'Danh bạ ở trang Giới thiệu', nhanEn: 'Open the About page', duong: TRANG.gioiThieu },
    ];
  }

  const coWeb = laChu(DV.websiteUrl) && /^https:\/\//.test(DV.websiteUrl);
  const coLichTiepDan = laChu(DV.lichTiepDan);

  const chuDe = [
    /* ===================================================================== */
    /* PHÁT HIỆN ĐẶC BIỆT — chạy trước khi chấm điểm                          */
    /* ===================================================================== */
    {
      id: 'so-pin-trong-cau',
      hoi: 'Tôi gõ mã PIN vào đây được không?',
      /* Sáu chữ số đứng cạnh chữ "pin", "mã", "otp"… hoặc cả câu chỉ có sáu chữ số.
         "bị lừa 500000 đồng" không tính — không có chữ nói về mã */
      batBuoc: (ngu) => {
        if (!/(?:^|\D)\d{6}(?!\d)/.test(ngu.goc)) return false;
        if (/^\s*\d{6}\s*$/.test(ngu.goc)) return true;
        return ngu.co('pin', 'mã', 'otp', 'code', 'xác minh', 'xác nhận', 'mật khẩu')
          && !ngu.co('đồng', 'triệu', 'nghìn', 'ngàn', 'vnd', 'tiền');
      },
      dap: `**Bà con đừng gõ mã PIN hay mã xác minh vào bất kỳ ô trò chuyện nào**, kể cả ô này. Chatbox không cần và không dùng các mã đó.

- **Mã PIN 6 số** chỉ nhập ở khung **"Trao đổi thêm với cán bộ"** (trang Tra cứu) để vào phòng trao đổi.
- **Mã xác minh 6 số** (gửi qua Zalo/SMS) chỉ nhập ở bước 4 khi gửi ý kiến.
- **Mã nhận kết quả 6 số** (lúc gửi khi mất mạng) nhập ở ô **"Nhận lại tin đã lưu lúc mất mạng"** trang Tra cứu.

Cán bộ công an **không bao giờ** hỏi các mã này qua điện thoại hay tin nhắn. Ai hỏi là kẻ gian.`,
      link: [MO_TRA_CUU],
      them: ['ma-pin', 'gia-danh-cong-an'],
    },
    {
      id: 'ma-trong-cau',
      hoi: 'Xem giúp tôi hồ sơ theo mã tra cứu',
      batBuoc: ({ goc }) => Boolean(timMaTraCuu(goc)),
      dap: ({ goc }) => `Chatbox **không xem được hồ sơ** — tôi chỉ hướng dẫn cách dùng trang. Bà con bấm nút bên dưới để mở trang Tra cứu với mã **${timMaTraCuu(goc)}**, trang sẽ hiện trạng thái xử lý.

Nhắc bà con: chỉ cần mã tra cứu để xem tiến độ. **Mã PIN thì giữ riêng**, không gửi cho ai.`,
      link: ({ goc }) => [{ nhan: `Tra cứu mã ${timMaTraCuu(goc)}`, nhanEn: `Track code ${timMaTraCuu(goc)}`, duong: `${TRANG.traCuu}?ma=${timMaTraCuu(goc)}` }],
      dapEn: ({ goc }) => `I can't open case files — I only explain how to use the site. Tap the button below to open the **Track** page with code **${timMaTraCuu(goc)}**; it shows the current status. Keep your **PIN** private.`,
      them: ['trang-thai', 'phong-trao-doi'],
    },

    /* ===================================================================== */
    /* KHẨN CẤP — ưu tiên trên hết                                            */
    /* ===================================================================== */
    {
      id: 'khan-cap',
      uuTien: true,
      hoi: 'Đang gặp nguy hiểm, cần công an đến ngay',
      hoiEn: 'I am in danger right now',
      tu: [
        ['following me', 4], ['someone is following', 4], ['being followed', 4], ['stalking me', 4],
        ['rơi xuống kênh', 4], ['rơi xuống sông', 4], ['rơi xuống ao', 4], ['rơi xuống hồ', 4], ['rơi xuống nước', 4], ['ngã xuống sông', 4], ['ngã xuống kênh', 4], ['ngã xuống ao', 4], ['đang chìm', 4], ['nhốt trong', 4], ['bị nhốt', 4], ['không cho ra', 4], ['giam lỏng', 4], ['không dậy được', 4], ['không đứng dậy được', 4], ['nằm bất động', 4], ['không cử động', 4], ['không tỉnh', 4], ['kêu cứu', 4], ['tiếng kêu cứu', 4], ['la cứu', 4], ['hét cứu', 4], ['tiếng la hét', 3], ['đi theo tôi', 4], ['bám theo', 4], ['theo dõi tôi', 4], ['rình rập', 3],
        ['cầm mã tấu', 4], ['cầm kiếm', 4], ['cầm rựa', 4], ['cầm dao phay', 4], ['cầm tuýp', 4], ['cầm gậy', 3], ['vác dao', 4], ['vác mã tấu', 4], ['mang hung khí', 4], ['kề dao', 4], ['dí dao', 4], ['chĩa dao', 4], ['trước cửa nhà tôi', 1.5], ['la hét', 1.5], ['đập cửa', 4], ['phá cửa', 4], ['đạp cửa', 4], ['xông vào nhà', 4], ['đòi vào nhà', 3], ['ném đá', 3], ['ném gạch', 3], ['đốt nhà', 4], ['tạt xăng', 4], ['tạt axit', 4], ['châm lửa', 3], ['đâm nhau', 2.5], ['chém nhau', 4], ['hỗn chiến', 4], ['ẩu đả', 3], ['kéo đến', 2], ['kéo tới', 2], ['không thở', 4], ['ngừng thở', 4], ['đột quỵ', 4], ['lên cơn', 3], ['co giật', 4], ['ngộ độc', 4], ['rắn cắn', 4], ['té lầu', 4], ['ngã từ trên cao', 4], ['tiếng nổ', 3], ['chập điện', 3], ['sập nhà', 4], ['nhà sập', 4], ['sập tường', 4], ['đè lên người', 4], ['machete', 4], ['has a knife', 4], ['has a gun', 4], ['with a knife', 3], ['with a gun', 3], ['knife', 1.5], ['gun', 1.5], ['weapon', 1.5],
        ['cướp đang', 4], ['kẻ gian đang', 4], ['cướp + ngoài cửa', 4], ['trộm + ngoài cửa', 4], ['có cướp', 3],
        ['đang bị tấn công', 4], ['đang bị hành hung', 4], ['đang bị đâm', 4], ['đang bị chém', 4], ['đang bị bắt cóc', 4], ['có người bị bắt cóc', 4], ['đuổi đánh', 4], ['đuổi chém', 4], ['cầm hung khí', 4], ['mùi khét', 1.5], ['khói bốc', 3], ['burglar', 4], ['someone broke in', 4], ['break in', 3], ['stabbed', 4], ['call the police', 3],
        ['cứu tôi', 4], ['cứu với', 4], ['cứu em', 4], ['cứu mẹ', 3], ['cứu bố', 3], ['cứu cháu', 3], ['cứu con tôi', 4],
        ['đang bị đánh', 4], ['đang đánh nhau', 4], ['đang đánh người', 4], ['đang cạy cửa', 4], ['cạy cửa', 3], ['phá khoá', 3],
        ['đang bị cướp', 4], ['đang cướp', 4], ['đang trộm', 4], ['có trộm trong nhà', 4], ['trộm đang', 4],
        ['đang bị theo dõi', 3], ['đang bị đe doạ', 4], ['đe doạ giết', 4], ['dọa giết', 4], ['đòi giết', 4],
        ['đâm chém', 3], ['bị đâm', 3], ['bị chém', 3], ['chém người', 3], ['cầm dao', 3], ['có súng', 1.5], ['cầm súng', 3], ['chĩa súng', 4], ['đang đe doạ', 4],
        ['cháy nhà', 4], ['nhà đang cháy', 4], ['đang cháy', 4], ['bốc cháy', 4], ['cháy rồi', 4], ['hỏa hoạn', 4], ['hoả hoạn', 4], ['đám cháy', 4],
        ['cháy lớn', 3], ['cháy to', 3], ['cháy nổ', 4], ['nổ bình gas', 4], ['khói lửa', 3], ['khói mù mịt', 3], ['mắc kẹt', 4], ['kẹt bên trong', 4],
        /* "cháy", "khói" đứng một chữ còn là "cháy hàng", "khói thuốc": riêng mỗi chữ không đủ báo khẩn, có cả hai thì đủ */
        ['!cháy', 1.5], ['!khói', 1.5],
        ['trộm vẫn còn', 4], ['vẫn còn trong nhà', 4], ['tôi đang trốn', 4], ['đang núp', 4], ['đang đột nhập', 4], ['đang leo rào', 4],
        ['có người lạ trong nhà', 4], ['doạ tự tử', 2],
        ['bị điện giật', 4], ['điện giật', 3], ['đuối nước', 4], ['chết đuối', 4], ['bắt cóc', 4], ['bị bắt cóc', 4],
        ['vừa bị tai nạn', 4], ['đang chảy máu', 4], ['chảy nhiều máu', 4], ['ngất xỉu', 3], ['bất tỉnh', 3],
        ['nguy hiểm tính mạng', 4], ['đang đập phá', 4], ['đập phá nhà', 3], ['đang quậy phá', 3], ['đang bị nhốt', 4], ['bị giam giữ', 3],
        ['in danger', 4], ['being attacked', 4], ['attacking me', 4], ['house on fire', 4], ['there is a fire', 4], ['someone is hurt', 4],
      ],
      tru: ['số khẩn cấp', 'nút khẩn cấp', 'mức khẩn cấp', 'phòng cháy', 'chữa cháy là gì', 'điểm đen', 'giao nộp', 'truy nã',
        'phòng tránh', 'phòng ngừa', 'phòng chống', 'cách phòng', 'bắt cóc online', 'bắt cóc trực tuyến', 'du học', 'cuộc gọi báo', 'gọi điện báo', 'gọi số', 'số mấy', 'số nào', 'số bao nhiêu', 'số điện thoại'],
      mau: ['Có người đang cầm dao đuổi chém ngoài đường', 'Nhà tôi đang bị trộm phá cửa vào', 'Ông hàng xóm ngã quỵ không thở được', 'Cứu với có người đuối nước ở kênh', 'Có kẻ lạ mặt đang leo vào nhà tôi', 'Bọn nó đang đánh nhau bằng gậy gộc trước quán', 'Có người bị nhốt trong nhà kêu cứu', 'Xe bồn bị lật xăng chảy ra đường', 'cuu toi voi co nguoi dang danh toi', 'Có người đang phá cửa nhà tôi', 'Cướp đang ở trong nhà', 'Có đánh nhau có dao ngoài đầu hẻm', 'Có người bị thương nặng nằm giữa đường', 'Nhà bên cháy to quá', 'Cứu tôi với có người cầm dao đuổi', 'Nhà hàng xóm đang cháy', 'Có trộm đang vào nhà tôi', 'Đang có đánh nhau trước cửa'],
      dap: (ngu) => {
        const loai = loaiNguyHiem(ngu);
        const truoc = loai === 'chay' ? '**114** (cứu hoả, cứu nạn)' : loai === 'yTe' ? '**115** (cấp cứu)' : '**113** (cảnh sát)';
        return `**Bà con gọi ngay ${truoc}** — đừng chờ nhắn tin trên trang web.

- **113** — Cảnh sát: đánh nhau, cướp, đe doạ, có kẻ gian
- **114** — Cứu hoả, cứu nạn cứu hộ
- **115** — Cấp cứu y tế

Trên trang có **nút SOS đỏ** ở góc dưới bên trái: bấm vào là gọi được 113 hoặc trực ban ${tenNgan} (${trucBan}). Giữ an toàn cho mình trước, tránh xa người có hung khí.

Việc đã qua, không còn nguy hiểm thì bà con gửi qua mục **Gửi ý kiến** để cán bộ xác minh.`;
      },
      dapEn: (ngu) => {
        const loai = loaiNguyHiem(ngu);
        const truoc = loai === 'chay' ? '114 (fire & rescue)' : loai === 'yTe' ? '115 (ambulance)' : '113 (police)';
        return `**Call ${truoc} now** — do not wait for a reply on the website.
- **113** — Police  ·  **114** — Fire & rescue  ·  **115** — Ambulance

The red **SOS** button at the bottom-left of the screen calls 113 or the ward police duty desk (${trucBan}). Stay safe and keep away from anyone armed.`;
      },
      link: (ngu) => {
        const loai = loaiNguyHiem(ngu);
        if (loai === 'chay') return [{ nhan: 'Gọi 114', nhanEn: 'Call 114', duong: 'tel:114' }, GOI_113];
        if (loai === 'yTe') return [{ nhan: 'Gọi 115', nhanEn: 'Call 115', duong: 'tel:115' }, GOI_113];
        return [GOI_113, GOI_TRUC_BAN];
      },
      them: ['so-khan-cap', 'nut-sos'],
    },
    {
      id: 'tu-hai',
      uuTien: true,
      hoi: 'Có người định tự làm hại mình',
      tu: [
        ['vĩnh biệt', 4], ['chào vĩnh biệt', 4], ['lời vĩnh biệt', 4], ['từ biệt', 3], ['trăn trối', 4], ['trăng trối', 4], ['di thư', 4], ['thư tuyệt mệnh', 4], ['tuyệt mệnh', 4], ['muốn biến mất', 3], ['định nhảy', 4], ['sắp nhảy', 4], ['đòi nhảy', 4], ['nhảy sông', 4], ['gieo mình', 4], ['đứng trên cầu', 3], ['trầm cảm nặng', 3], ['thuốc diệt cỏ', 3], ['uống thuốc diệt cỏ', 4], ['goodbye forever', 4], ['suicide note', 4],
        ['uống thuốc ngủ', 4], ['thuốc ngủ', 3], ['uống nhiều thuốc', 4], ['uống thuốc chuột', 4], ['thuốc trừ sâu', 3], ['cắt cổ tay', 4], ['cắt tay', 2], ['không thiết sống', 4], ['muốn chết quách', 4], ['chết cho xong', 4], ['want to die', 4], ['self harm', 4], ['hurt myself', 4],
        ['muốn tự tử', 4], ['định tự tử', 4], ['đòi tự tử', 4], ['doạ tự tử', 4], ['người tự tử', 4], ['tự tử', 3], ['tự sát', 4], ['tự vẫn', 4],
        ['tôi muốn chết', 4], ['em muốn chết', 4], ['con muốn chết', 4], ['muốn chết', 2],
        ['không muốn sống', 4], ['chán sống', 4], ['nhảy cầu', 4], ['nhảy lầu', 3], ['treo cổ', 4], ['tự làm hại', 4], ['rạch tay', 4],
        ['uống thuốc tự tử', 4], ['kết thúc cuộc đời', 4], ['suicide', 4], ['kill myself', 4], ['end my life', 4],
      ],
      /* Nói quá kiểu "chậm muốn chết", "không muốn sống ở đây nữa" — không phải ý định tự hại */
      tru: ['chậm muốn chết', 'mệt muốn chết', 'nóng muốn chết', 'đói muốn chết', 'lâu muốn chết', 'sợ muốn chết', 'cười muốn chết',
        'buồn cười', 'sống ở', 'sống tại', 'sống gần', 'sống chung', 'sống cạnh'],
      mau: ['Tôi mệt mỏi quá không muốn sống nữa', 'Em không còn thiết tha gì muốn kết thúc tất cả', 'Con tôi nhắn tin vĩnh biệt rồi khoá máy', 'Bạn tôi đang đứng trên sân thượng định nhảy xuống', 'Có người uống thuốc tự tử', 'Chị tôi trầm cảm nặng có ý định tự sát', 'Tôi không muốn sống nữa', 'Em gái tôi định uống thuốc tự tử', 'Có người đứng trên cầu định nhảy xuống', 'Bạn tôi nói muốn kết thúc cuộc đời'],
      dap: `Tôi rất tiếc khi bà con đang phải trải qua chuyện này.

**Nếu bà con hoặc ai đó đang có ý định tự làm hại mình, hãy gọi ngay 115 (cấp cứu) hoặc 113**, ở cạnh người đó và cất xa những vật có thể gây nguy hiểm.

Bà con không phải một mình: hãy nói ngay với một người thân, người bạn tin cậy. Trực ban ${tenNgan} nghe máy 24/24: **${trucBan}**.`,
      dapEn: `I'm sorry you're going through this. **If you or someone near you may act on thoughts of self-harm, call 115 (ambulance) or 113 now**, stay with the person and remove anything dangerous. Please reach out to someone you trust right away. The ward police duty desk answers 24/7: **${trucBan}**.`,
      link: [{ nhan: 'Gọi 115', nhanEn: 'Call 115', duong: 'tel:115' }, GOI_113],
      them: ['so-khan-cap'],
    },
    {
      id: 'so-khan-cap',
      hoi: 'Các số điện thoại khẩn cấp là số nào?',
      hoiEn: 'What are the emergency numbers?',
      tu: [
        ['ambulance', 4], ['fire brigade', 4], ['fire department', 4], ['police number', 4], ['what number', 3], ['gọi cấp cứu', 4], ['gọi cứu hoả', 4], ['gọi cứu hỏa', 4], ['số cứu nạn', 4], ['số cứu hộ', 4], ['số 113', 4], ['số 114', 4], ['số 115', 4],
        ['số khẩn cấp', 4], ['số điện thoại khẩn cấp', 4], ['đường dây nóng', 3], ['gọi số nào', 3], ['gọi số mấy', 3],
        ['113', 3], ['114', 3], ['115', 3], ['111', 3], ['số cấp cứu', 4], ['số cứu hỏa', 4], ['số cứu hoả', 4], ['cứu thương', 3],
        ['số công an', 3], ['số cảnh sát', 3], ['cảnh sát cơ động', 2], ['emergency number', 4], ['emergency', 2], ['hotline', 2],
      ],
      tru: ['trực ban', 'phường'],
      mau: ['Số điện thoại cứu hỏa là số mấy', 'Gọi xe cứu thương số nào', 'Các số điện thoại khẩn cấp', 'Báo cháy gọi số nào', 'Gọi cảnh sát số mấy', 'Gọi cấp cứu số mấy', 'Cháy nhà gọi số nào', 'Số cảnh sát là số mấy', 'Số cứu hộ cứu nạn', 'Đường dây nóng công an', 'Số gọi công an là bao nhiêu', 'Cháy nhà gọi số mấy', 'Gọi cấp cứu số nào', 'Số tổng đài bảo vệ trẻ em'],
      dap: `**Số khẩn cấp (gọi miễn phí, 24/24):**
- **113** — Cảnh sát: tội phạm, đánh nhau, việc an ninh trật tự đang xảy ra
- **114** — Cứu hoả, cứu nạn cứu hộ
- **115** — Cấp cứu y tế
- **111** — Tổng đài quốc gia bảo vệ trẻ em

Trực ban **${ten}**: **${trucBan}**.
Trên trang có nút **SOS đỏ** ở góc dưới bên trái để gọi nhanh.`,
      dapEn: `**Emergency numbers (free, 24/7):**
- **113** — Police
- **114** — Fire & rescue
- **115** — Ambulance
- **111** — National child protection hotline

Ward police duty desk: **${trucBan}**. The red **SOS** button (bottom-left) calls quickly.`,
      link: [GOI_113, GOI_TRUC_BAN],
      them: ['nut-sos', 'lien-he'],
    },
    {
      id: 'nut-sos',
      hoi: 'Nút SOS đỏ dùng làm gì?',
      tu: [
        ['nút đỏ', 3], ['nút gọi khẩn', 4], ['sos button', 4],['nút sos', 4], ['sos', 3], ['nút đỏ', 3], ['nút tròn đỏ', 4], ['nút khẩn cấp', 4], ['nút gọi khẩn', 4], ['nút gọi nhanh', 3]],
      mau: ['Nút SOS trên trang dùng thế nào', 'Bấm nút đỏ khẩn cấp thì sao', 'Nút gọi khẩn trên web nằm ở đâu', 'Nút SOS có gọi trực ban không', 'Nút đỏ góc màn hình để làm gì', 'Bấm SOS có gọi luôn không', 'Nút khẩn cấp trên trang ở đâu', 'Cái nút đỏ góc dưới là gì', 'Bấm SOS thì sao'],
      dap: `**Nút SOS** là nút tròn màu đỏ ở **góc dưới bên trái** màn hình, trang nào cũng có. Bấm vào sẽ hiện hai lựa chọn:
- **113** — Cảnh sát phản ứng nhanh
- **${trucBan}** — Trực ban ${tenNgan}

Chỉ dùng khi tình huống khẩn cấp cần lực lượng có mặt ngay. Việc chưa gấp, bà con gửi ý kiến để được xử lý theo quy trình.`,
      them: ['so-khan-cap', 'gui-y-kien'],
    },
    {
      id: 'bao-luc-gia-dinh',
      hoi: 'Bị bạo lực gia đình thì báo ở đâu?',
      tu: [
        ['bị bố đánh', 4], ['bị cha đánh', 4], ['!bị ba đánh', 4], ['bị mẹ đánh', 4], ['bị dượng đánh', 4], ['bị mẹ kế đánh', 4], ['bị anh trai đánh', 4], ['bị con đánh', 4], ['bị con trai đánh', 4], ['bố + đánh + mẹ', 4], ['cha + đánh + mẹ', 4], ['chồng + bạo hành', 4], ['đánh vợ con', 4], ['bạo hành vợ', 4], ['bạo hành trẻ', 4], ['đánh con dã man', 4], ['nhốt con', 3], ['bỏ đói', 3],
        ['đánh mẹ', 4], ['đánh bố', 4], ['đánh cha', 4], ['đánh vợ', 4], ['đánh chồng', 4], ['bố đánh mẹ', 4], ['cha đánh mẹ', 4], ['!ba đánh mẹ', 4], ['con đánh bố', 4], ['con đánh mẹ', 4], ['con đánh cha', 4], ['!đánh bà', 3], ['!đánh ông', 3],
        ['đánh đập', 3], ['đánh đập vợ con', 4], ['bị chồng đánh', 4], ['chồng đánh', 4], ['bị vợ đánh', 4], ['ngược đãi', 4], ['hành hạ', 4], ['bố dượng', 3], ['mẹ kế', 3], ['my husband hits me', 4], ['beats me', 4],
        ['bạo lực gia đình', 4], ['chồng đánh vợ', 4], ['bị chồng đánh', 4], ['vợ đánh chồng', 3], ['bố đánh con', 3], ['cha đánh con', 3],
        ['bị bạo hành', 4], ['bạo hành', 3], ['ngược đãi', 3], ['đánh đập', 3], ['bị người nhà đánh', 4], ['say rượu đánh', 3],
        ['domestic violence', 4],
        ['chồng + đánh', 4], ['say rượu + đánh', 4], ['đánh + vợ', 4], ['bố + đánh + con', 4], ['cha + đánh + con', 4], ['bạo hành + con', 4],
      ],
      mau: ['Chồng tôi hay đánh tôi mỗi khi say xỉn', 'Con trai đánh đập cha mẹ già', 'Nghe tiếng trẻ con nhà bên khóc vì bị đánh mỗi ngày', 'Vợ bị chồng hành hạ phải làm sao', 'Bố dượng bạo hành em tôi', 'Bị người nhà đánh đuổi ra khỏi nhà', 'Mẹ kế ngược đãi con chồng', 'Tôi bị bạo lực gia đình cần giúp đỡ', 'Chồng tôi say rượu về đánh vợ', 'Hàng xóm hay đánh đập con cái', 'Tôi bị chồng bạo hành nhiều năm', 'Bị người nhà ngược đãi thì báo ai', 'Chồng tôi say rượu hay đánh mẹ con tôi', 'Hàng xóm đánh con rất dã man'],
      dap: `**Đang bị đánh hoặc bị đe doạ ngay lúc này: gọi 113**, hoặc bấm nút SOS đỏ ở góc dưới bên trái. Trẻ em bị bạo hành: gọi thêm **111** (Tổng đài quốc gia bảo vệ trẻ em, miễn phí).

Việc đã xảy ra, bà con báo qua mục **Gửi ý kiến**: kể rõ ai, ở đâu, từ khi nào, có thương tích không, kèm ảnh nếu có. Có đánh đập, gây thương tích, đe doạ thì chọn nhóm **Tố giác tin báo** — nhóm này **gửi ẩn danh được**.

Bà con cũng có thể đến thẳng trụ sở ${ten}; trực ban nghe máy 24/24: ${trucBan}.`,
      link: [GOI_113, MO_GUI],
      them: ['gui-an-danh', 'so-bi-tra-thu'],
    },
    {
      id: 'xam-hai',
      hoi: 'Trẻ em bị xâm hại, quấy rối thì làm sao?',
      tu: [
        ['sờ soạng', 4], ['sờ ngực', 4], ['sờ mông', 4], ['sờ vùng kín', 4], ['đụng chạm', 3], ['giở trò', 3], ['đồi bại', 4], ['thú tính', 4], ['bắt cởi', 4], ['tung clip', 4], ['đòi tung', 4], ['dọa phát tán', 4], ['clip riêng tư', 4], ['ảnh riêng tư', 4], ['video riêng tư', 4], ['clip sex', 4], ['tung lên mạng', 3], ['phát tán', 3], ['ấu dâm', 4], ['lạm dụng tình dục', 4], ['ép quan hệ', 4], ['cưỡng bức', 4], ['nhắn tin gạ', 4], ['gửi ảnh nóng', 4], ['groping', 4], ['touched me', 3], ['leak my photos', 4], ['sextortion', 4],
        ['người lạ dụ', 4], ['dụ con', 4], ['dụ trẻ', 4], ['dụ cháu', 4], ['dụ bé', 4], ['dụ + lên xe', 4], ['dụ + đi theo', 4],
        ['ảnh nóng', 4], ['clip nóng', 4], ['tung ảnh', 4], ['doạ tung', 4], ['phát tán ảnh', 4], ['phát tán clip', 4], ['tống tiền tình dục', 4],
        ['dụ dỗ', 3], ['nhắn tin dụ dỗ', 4], ['gạ gẫm', 4], ['gạ tình', 4], ['ảnh nhạy cảm', 4], ['clip nhạy cảm', 4], ['ảnh khoả thân', 4], ['sờ mó', 4], ['động chạm', 3], ['quay lén', 4], ['sexual abuse', 4], ['harassment', 4],
        ['xâm hại', 4], ['xâm hại tình dục', 4], ['xâm hại trẻ em', 4], ['dâm ô', 4], ['hiếp dâm', 4], ['cưỡng hiếp', 4],
        ['quấy rối tình dục', 4], ['sàm sỡ', 3], ['quấy rối', 2], ['dụ dỗ trẻ', 3], ['lạm dụng', 3], ['sexual', 3],
      ],
      mau: ['Con tôi bị người lớn sờ mó', 'Có người gửi tin nhắn gạ tình cho con gái tôi', 'Bị người yêu cũ dọa tung clip nóng', 'Bị quay lén trong nhà vệ sinh', 'Bé gái bị hàng xóm xâm hại', 'Bị quấy rối tình dục ở chỗ làm', 'Có kẻ đòi tiền nếu không sẽ phát tán ảnh nhạy cảm', 'Trẻ em bị dâm ô báo ở đâu', 'Có người sàm sỡ con tôi', 'Con gái bị quấy rối trên mạng', 'Bị dọa tung ảnh nhạy cảm', 'Phát hiện người lạ dụ dỗ trẻ em', 'Học sinh bị xâm hại thì báo ở đâu'],
      dap: `**Việc đang xảy ra hoặc nạn nhân đang gặp nguy hiểm: gọi ngay 113.** Với trẻ em, gọi thêm **111** — Tổng đài quốc gia bảo vệ trẻ em (miễn phí, 24/24).

- Đưa nạn nhân tới nơi an toàn; cần thì đưa đi khám (gọi 115).
- **Giữ nguyên chứng cứ**: quần áo, tin nhắn, hình ảnh; đừng tự đối chất với người bị nghi.
- Báo qua mục **Gửi ý kiến**, nhóm **Tố giác tin báo** — **gửi ẩn danh được**, cán bộ không xem được danh tính người gửi ẩn danh.`,
      link: [GOI_113, { nhan: 'Gọi 111', duong: 'tel:111' }],
      them: ['gui-an-danh', 'so-bi-tra-thu'],
    },
    {
      id: 'tim-nguoi-lac',
      hoi: 'Người thân đi lạc, mất tích thì báo thế nào?',
      tu: [
        ['chưa về', 2], ['đi học chưa về', 4], ['đi chơi chưa về', 4], ['đi làm chưa về', 4], ['giờ này chưa về', 4], ['tới giờ chưa về', 4], ['không liên lạc được', 4], ['gọi không được', 2], ['gọi không bắt máy', 3], ['không bắt máy', 2.5], ['bỏ đi đâu', 3], ['trốn nhà', 4], ['bỏ nhà', 4], ['lạc con', 4], ['biệt tích', 4], ['mất tăm', 4], ['tung tích', 3], ['tìm con', 4], ['tìm cháu', 3], ['cả đêm không về', 4], ['mấy ngày không về', 4], ['từ hôm qua chưa về', 4],
        ['bị lẫn', 4], ['!lẫn', 2], ['lú lẫn', 4], ['đi đâu mất', 4], ['đi mất', 3], ['không thấy đâu', 4], ['người già đi lạc', 4],
        ['đi lạc', 4], ['lạc đường', 3], ['lạc mất', 4], ['không thấy về', 4], ['mất liên lạc', 3], ['bỏ nhà đi', 4], ['không về nhà', 3], ['missing child', 4], ['lost child', 4], ['missing person', 4],
        ['đi lạc', 4], ['bị lạc', 3], ['lạc đường', 3], ['mất tích', 4], ['bỏ nhà đi', 4], ['không thấy về', 3], ['chưa về nhà', 3],
        ['tìm người', 3], ['tìm người thân', 4], ['trẻ lạc', 4], ['người già đi lạc', 4], ['missing person', 4],
      ],
      mau: ['Mẹ tôi lớn tuổi đi đâu mất từ sáng chưa về', 'Con tôi bỏ nhà đi đã hai ngày', 'Bé nhà tôi bị lạc ở siêu thị', 'Người thân mất liên lạc nhiều ngày phải làm sao', 'Muốn báo người mất tích', 'Ông tôi bị lẫn đi lạc không biết đường về', 'Em tôi đi học không về nhà gọi không bắt máy', 'Con tôi đi lạc ở chợ', 'Bà nội bị lẫn đi đâu mất', 'Người nhà mất liên lạc từ hôm qua', 'Con bỏ nhà đi chưa về', 'Báo người mất tích thế nào', 'Bà tôi lẫn đi lạc từ chiều chưa về', 'Con tôi đi học không thấy về'],
      tru: ['mã', 'tiền', 'kết quả', 'hàng', 'đơn', 'tin nhắn'],
      dap: `**Bà con gọi ngay trực ban ${tenNgan}: ${trucBan}**, hoặc **113** nếu nghi người đó đang gặp nguy hiểm (trẻ nhỏ, người già lẫn, người bệnh). Không cần đợi qua một ngày mới báo.

Chuẩn bị sẵn: ảnh gần nhất, đặc điểm nhận dạng, quần áo đang mặc, nơi thấy lần cuối, giờ đi, số điện thoại của người đó.

Báo qua trang web thì chậm hơn gọi điện — chỉ dùng mục **Gửi ý kiến** để bổ sung thông tin sau khi đã gọi.`,
      link: [GOI_TRUC_BAN, GOI_113],
      them: ['so-khan-cap'],
    },
    {
      id: 'tai-nan-giao-thong',
      hoi: 'Gặp tai nạn giao thông thì làm gì?',
      tu: [
        ['ô tô quẹt', 4], ['ô tô tông', 4], ['ô tô đâm', 4], ['xe máy quẹt', 4], ['xe máy tông', 4], ['xe máy đâm', 4], ['xe tải tông', 4], ['xe tải đâm', 4], ['quẹt + chạy', 4], ['tông + chạy', 4], ['đâm + chạy luôn', 4], ['chạy luôn', 2], ['không dừng lại', 3], ['xe + đâm nhau', 4], ['tông nhau', 4], ['đụng nhau', 4], ['va nhau', 3], ['lật xe', 4], ['xe lật', 4],
        ['xe đụng', 4], ['bị xe', 2], ['đụng ngã', 4], ['tông ngã', 4], ['quẹt ngã', 4], ['xe quẹt', 4], ['té xe', 3], ['ngã xe', 3], ['bị xe tông', 4],
        ['bị quẹt', 4], ['quẹt + bỏ đi', 4], ['tông + bỏ đi', 4], ['đâm + bỏ đi', 4], ['bị tông', 4], ['bị đụng', 4],
        ['va chạm', 4], ['va chạm giao thông', 4], ['đụng xe', 4], ['tông xe', 4], ['gây tai nạn', 4], ['car accident', 4], ['traffic accident', 4], ['hit and run', 4],
        ['tai nạn giao thông', 4], ['va chạm giao thông', 4], ['va chạm xe', 3], ['đụng xe', 3], ['tông xe', 3], ['bị tông', 3],
        ['xe đâm', 3], ['bỏ chạy sau tai nạn', 4], ['gây tai nạn bỏ chạy', 4], ['tai nạn', 2],
        ['xe tông', 4], ['tông + bỏ chạy', 4], ['đâm + bỏ chạy', 4], ['quẹt xe', 3],
      ],
      tru: ['hay tai nạn', 'nhiều tai nạn', 'hay bị tai nạn', 'đụng chạm', 'điểm đen', 'khu hay', 'thường xảy ra'],
      mau: ['Bị xe đụng phải làm gì', 'Va quẹt xe máy người kia bỏ chạy', 'Thấy người bị tai nạn nằm trên đường', 'Xe ô tô tông vào nhà tôi', 'Tai nạn giao thông có người bị thương', 'Bị xe tải quẹt ngã', 'Gây tai nạn rồi bỏ trốn thì báo ở đâu', 'Vừa bị xe tông rồi bỏ chạy', 'Va chạm giao thông phải làm gì', 'Thấy tai nạn trên đường thì gọi ai', 'Bị đụng xe cần ghi lại gì', 'Tôi vừa bị xe tông rồi bỏ chạy', 'Thấy tai nạn ngoài đường phải gọi ai'],
      dap: `- **Có người bị thương: gọi 115** (cấp cứu). Không tự ý di chuyển người bị thương nặng nếu chỗ đó không nguy hiểm.
- **Gọi 113** hoặc trực ban ${tenNgan} (${trucBan}) để công an tới giải quyết.
- Nếu an toàn, giữ nguyên hiện trường; chụp ảnh vị trí xe, biển số, ghi lại người chứng kiến.

Xe gây tai nạn đã bỏ chạy: ghi nhớ biển số, màu xe, hướng chạy rồi báo ngay. Việc đã qua có thể gửi thêm qua mục **Gửi ý kiến**, kèm ảnh.`,
      link: [{ nhan: 'Gọi 115', duong: 'tel:115' }, GOI_113],
      them: ['diem-den', 'so-khan-cap'],
    },

    /* ===================================================================== */
    /* TRÒ CHUYỆN                                                              */
    /* ===================================================================== */
    {
      id: 'chao-hoi',
      hoi: 'Xin chào',
      hoiEn: 'Hello',
      tu: [
        ['cho hỏi', 1.5], ['hỏi chút', 1.5], ['cho hỏi chút', 1.5], ['em ơi', 1.5], ['anh ơi', 1.5], ['ad ơi', 2],
        ['xin chào', 3], ['chào bạn', 3], ['chào trợ lý', 3], ['chào chatbox', 3], ['chào em', 3], ['chào anh', 3], ['chào chị', 3], ['chào ad', 3],
        ['chào', 2], ['alo', 2], ['hello', 3], ['hi', 2], ['hey', 2], ['good morning', 3], ['chào buổi sáng', 3], ['có ai không', 3], ['có ai ở đó không', 3],
        ['giúp tôi', 1.5], ['giúp mình', 1.5], ['giúp em', 1.5], ['giúp với', 1.5], ['cần giúp', 1.5], ['cần hỗ trợ', 1.5], ['help', 1.5],
        ['bạn giúp được gì', 4], ['hỏi được gì', 4], ['bạn làm được gì', 4], ['what can you do', 4],
      ],
      mau: ['Xin chào', 'Chào em', 'Hi bạn', 'Alo alo', 'Chào buổi sáng', 'Hello ad', 'Chào bạn', 'Xin chào trợ lý', 'Alo có ai không', 'Chào buổi tối'],
      tru: ['dịch', 'câu hello', 'nghĩa là', 'vĩnh biệt', 'từ biệt', 'trăn trối', 'trăng trối'],
      dap: `Chào bà con! Tôi là **chatbox hỗ trợ của ${ten}**. Tôi hướng dẫn cách dùng trang web: gửi ý kiến, gửi ẩn danh, tra cứu kết quả, mã PIN và phòng trao đổi, bảo mật thông tin, cảnh giác lừa đảo, số điện thoại cần gọi…

Bà con cứ gõ câu hỏi tự nhiên, **không cần dấu**. Việc khẩn cấp xin gọi ngay **113**.`,
      dapEn: `Hello! I'm the **support chatbox of ${ten}**. I can explain how to use this website: sending feedback or a crime report, staying anonymous, tracking your case, the PIN chat room, privacy, scams and who to call. In an emergency, call **113** now.`,
      them: ['gui-y-kien', 'gui-an-danh', 'tra-cuu'],
    },
    {
      id: 'cam-on',
      hoi: 'Cảm ơn',
      hoiEn: 'Thanks',
      tu: [
        ['cảm ơn nhiều', 3], ['cám ơn nhiều', 3], ['ok cảm ơn', 3],['cảm ơn', 3], ['cám ơn', 3], ['thank you', 3], ['tốt quá', 2], ['hay quá', 2], ['được rồi', 2], ['ok rồi', 2], ['hiểu rồi', 2], ['rõ rồi', 2]],
      tru: ['thư cảm ơn', 'chuyển giúp'],
      mau: ['Cảm ơn', 'Cảm ơn nhiều nhé', 'Thank you', 'Tốt quá cảm ơn bạn', 'Ok cám ơn ad', 'Hiểu rồi cảm ơn', 'Cảm ơn bạn nhiều', 'Ok cảm ơn nha', 'Cám ơn đã hướng dẫn'],
      dap: `Dạ không có gì ạ! Bà con cần hỏi thêm cứ gõ vào đây. Việc gấp xin gọi **113** hoặc trực ban **${trucBan}**.`,
      dapEn: `You're welcome! Ask me anything else about the website. For emergencies call **113**.`,
      them: ['gui-y-kien', 'tra-cuu'],
    },
    {
      id: 'tam-biet',
      hoi: 'Tạm biệt',
      tu: [
        ['hẹn gặp lại', 3], ['goodbye', 3],['tạm biệt', 3], ['bye', 3], ['goodbye', 3], ['hẹn gặp lại', 3], ['chào nhé', 2]],
      mau: ['Tạm biệt', 'Bye', 'Hẹn gặp lại', 'Goodbye', 'Tôi không hỏi nữa', 'Bye bye', 'Chào nhé hẹn gặp lại'],
      tru: ['vĩnh biệt', 'từ biệt', 'trăn trối', 'trăng trối'],
      dap: `Chào bà con, chúc bà con bình an! Cần gì cứ quay lại hỏi. Dùng máy chung thì nhớ bấm biểu tượng **thùng rác** ở đầu khung này để xoá cuộc trò chuyện.`,
      them: [],
    },
    {
      id: 'tro-ly-la-ai',
      hoi: 'Bạn là ai? Có phải người thật không?',
      hoiEn: 'Who are you?',
      tu: [
        ['máy hay người', 4], ['người hay máy', 4],
        ['bạn là ai', 4], ['em là ai', 3], ['mày là ai', 3], ['ai đang trả lời', 4], ['người thật', 3], ['người hay máy', 4], ['là máy à', 3],
        ['có phải ai không', 3], ['trí tuệ nhân tạo', 3], ['chatbot', 3], ['chat bot', 3], ['robot', 3], ['trợ lý ảo', 3], ['chatbox', 3], ['chat box', 3],
        ['nói chuyện với cán bộ', 3], ['gặp cán bộ', 3], ['gặp người thật', 4], ['who are you', 4], ['are you a bot', 4], ['are you human', 4],
      ],
      tru: ['không phải robot', 'không phải người máy', 'bấm không được', 'tích', 'lưu'],
      mau: ['Bạn là ai', 'Bạn là người hay máy', 'Đây là cán bộ trả lời hay máy trả lời', 'Bạn có phải AI không', 'Tôi đang chat với ai', 'Are you a bot', 'Đang nói chuyện với người hay máy', 'Bạn có phải công an không', 'Ai đang trả lời tôi vậy', 'Bạn là chatbot à'],
      dap: `Tôi là **chatbox hỗ trợ** của ${ten} — **không phải cán bộ, cũng không phải người thật**. Tôi trả lời theo bộ thông tin soạn sẵn về cách dùng trang web, chạy ngay trên máy của bà con.

Tôi **không xem được hồ sơ**, **không nhận tin báo** và **không chuyển lời** cho cán bộ.
- Muốn trao đổi với cán bộ về việc đã gửi: vào **Tra cứu** → nhập mã → **"Trao đổi thêm với cán bộ"** bằng mã PIN.
- Muốn nói chuyện trực tiếp: gọi trực ban **${trucBan}** (24/24).`,
      dapEn: `I'm the website's **support chatbox**, not an officer or a human. I answer from pre-written information about how to use the site and run entirely on your device. I can't see case files, accept reports or pass messages to officers. To talk to an officer, call the duty desk **${trucBan}**.`,
      link: [GOI_TRUC_BAN],
      them: ['tro-ly-luu-gi', 'phong-trao-doi'],
    },
    {
      id: 'tro-ly-luu-gi',
      hoi: 'Chatbox có lưu câu hỏi của tôi không?',
      tu: [
        ['ghi lại', 3], ['ghi lại những gì', 4], ['những gì tôi nói', 4], ['những gì tôi hỏi', 4], ['nhớ những gì', 3],
        ['lưu lại', 3], ['có lưu', 3], ['lưu + hỏi', 4], ['lưu + câu hỏi', 4], ['lưu + trò chuyện', 4], ['lịch sử trò chuyện', 4], ['lịch sử chat', 4], ['xoá lịch sử', 4], ['xóa lịch sử', 4], ['do you store', 4], ['do you save', 4], ['chat history', 4],
        ['lưu câu hỏi', 4], ['lưu tin nhắn', 3], ['lưu cuộc trò chuyện', 4], ['ghi lại câu hỏi', 4], ['ai đọc được', 3],
        ['xoá hội thoại', 4], ['xóa hội thoại', 4], ['xoá cuộc trò chuyện', 4], ['xoá tin nhắn với trợ lý', 4], ['gửi đi đâu', 3],
        ['trợ lý có lưu', 4], ['chatbox có lưu', 4], ['câu hỏi có bị gửi', 4], ['google có đọc', 3],
      ],
      mau: ['Bạn có lưu câu hỏi của tôi không', 'Cuộc trò chuyện này có ai xem không', 'Những gì tôi hỏi có gửi cho công an không', 'Làm sao xoá lịch sử trò chuyện', 'Tin nhắn với trợ lý được lưu ở đâu', 'Do you save my messages', 'Bạn có lưu lại tin nhắn của tôi không', 'Câu hỏi của tôi có ai đọc không', 'Xoá cuộc trò chuyện này thế nào', 'Lịch sử chat lưu ở đâu'],
      dap: `**Không.** Chatbox chạy ngay trên trình duyệt của bà con: câu hỏi **không gửi lên máy chủ**, không gửi cho dịch vụ nào bên ngoài, cán bộ không đọc được.

Cuộc trò chuyện chỉ giữ tạm trong thẻ trình duyệt đang mở để bà con xem lại, **đóng thẻ là mất**. Muốn xoá ngay, bấm biểu tượng **thùng rác** ở đầu khung trò chuyện — nên làm khi dùng máy chung.

Dù vậy, đừng gõ mã PIN, mật khẩu hay chi tiết tố giác vào đây — tố giác thì gửi ở mục **Gửi ý kiến**.`,
      dapEn: `**No.** The assistant runs inside your browser: questions are not sent to the server or any outside service, and officers can't read them. The conversation is kept only in this browser tab and disappears when you close it; the trash icon at the top clears it now.`,
      them: ['tro-ly-la-ai', 'bao-tin-toi-pham'],
    },
    {
      id: 'phan-nan-tro-ly',
      hoi: 'Chatbox trả lời không đúng ý tôi',
      tu: [
        ['không đúng gì', 4], ['trả lời sai', 4],
        ['như không trả lời', 4], ['trả lời cho có', 4], ['chẳng trả lời', 3],
        ['chẳng liên quan', 4], ['không liên quan', 3], ['lạc đề', 4], ['không đúng câu hỏi', 4], ['không phải cái tôi hỏi', 4], ['không phải ý tôi', 4], ['sai bét', 4], ['trả lời gì vậy', 3], ['chả hiểu', 3], ['không giúp ích', 4], ['irrelevant', 4],
        ['ngu quá', 4], ['trả lời ngu', 4], ['!ngu', 2], ['trả lời dở', 4], ['trả lời lung tung', 4], ['lung tung', 3], ['không giúp được gì', 4], ['chẳng giúp được gì', 4], ['không trả lời đúng', 4], ['you are useless', 4], ['stupid', 3], ['not helpful', 4],
        ['trả lời sai', 4], ['trả lời không đúng', 4], ['không đúng ý', 3], ['không hiểu gì', 3], ['bạn không hiểu', 3], ['vô dụng', 3],
        ['bot ngu', 4], ['trợ lý ngu', 4], ['chatbox ngu', 4], ['ngu thế', 3], ['đồ ngu', 3], ['dở quá', 3], ['tệ quá', 3], ['hỏi một đằng', 4], ['vớ vẩn', 3],
        ['dm', 2], ['dcm', 3], ['vcl', 3], ['vkl', 3], ['clgt', 3], ['useless', 3], ['wrong answer', 4],
      ],
      mau: ['Trả lời sai rồi', 'Bạn không hiểu câu tôi hỏi', 'Hỏi gì cũng không trả lời được', 'Trợ lý vô dụng quá', 'Không phải ý tôi', 'Trả lời không đúng trọng tâm', 'Bạn trả lời không đúng', 'Không hiểu ý tôi gì cả', 'Trả lời vớ vẩn', 'Hỏi một đằng trả lời một nẻo'],
      tru: ['cán bộ'],
      dap: `Xin lỗi bà con, tôi chỉ là chatbox hỗ trợ trả lời theo bộ thông tin soạn sẵn nên có lúc chưa hiểu đúng ý.

Bà con thử hỏi ngắn gọn hơn, mỗi lần **một việc** (ví dụ: "mất mã PIN", "gửi ẩn danh", "tra cứu ở đâu"). Muốn gặp người thật: gọi trực ban **${trucBan}**. Góp ý cho trang web thì gửi ở mục **Gửi ý kiến**, nhóm **Đề xuất, thắc mắc**.`,
      link: [GOI_TRUC_BAN],
      them: ['gop-y-trang-web', 'gui-y-kien', 'tra-cuu'],
    },

    /* ===================================================================== */
    /* VỀ TRANG WEB                                                            */
    /* ===================================================================== */
    {
      id: 'gioi-thieu-he-thong',
      hoi: 'Trang web này dùng để làm gì?',
      hoiEn: 'What is this website for?',
      tu: [
        ['what can i report', 4], ['what + report + here', 4],
        ['ai quản lý', 4], ['ai lập', 4], ['ai làm trang', 4], ['đơn vị nào quản lý', 4], ['ai vận hành', 4], ['trang này của ai', 4], ['who runs', 4], ['who owns', 4],
        ['trang web này', 3], ['web này là gì', 4], ['trang này là gì', 4], ['dùng để làm gì', 3], ['điểm chạm an ninh', 4],
        ['hộp thư an ninh', 4], ['có những chức năng gì', 4], ['làm được gì', 3], ['giới thiệu', 2], ['của ai', 2],
        ['what is this website', 4], ['what is this site', 4], ['what can i do here', 4],
      ],
      tru: ['official', 'có thật', 'trợ lý', 'chatbox', 'bạn là ai'],
      mau: ['Trang này dùng để làm gì', 'Đây là trang gì vậy', 'Trang web này có những chức năng gì', 'Ai quản lý trang này', 'Trang này giúp được gì cho người dân', 'What is this website for', 'Trang này để làm gì', 'Web này của cơ quan nào', 'Ở đây làm được những gì', 'Giới thiệu về trang này', 'Tôi có thể báo những việc gì ở đây', 'Điểm Chạm An Ninh là gì', 'Trang này giúp được gì cho dân'],
      dap: `**Điểm Chạm An Ninh** là kênh tiếp nhận ý kiến, phản ánh, kiến nghị và **tố giác tội phạm** trực tuyến của **${ten}**. Bà con dùng được trên điện thoại, không cần tài khoản:
- **Gửi ý kiến** — 5 bước, khoảng 1 phút; tố giác có thể **gửi ẩn danh**
- **Tra cứu** — xem tiến độ bằng mã 6 ký tự, trao đổi với cán bộ bằng mã PIN
- **Tin tức** — tin an ninh, cảnh giác lừa đảo, hướng dẫn thủ tục
- **Bản đồ** an ninh địa bàn và **Điểm đen** giao thông, dự báo mưa ngập

Việc khẩn cấp: gọi **113**.`,
      dapEn: `**Diem Cham An Ninh** is the online channel of **${ten}** for feedback, complaints and **crime reports**. No account needed: **Submit report** (crime reports can be anonymous), **Track** your case with a 6-character code, read **News**, see the security **Map** and traffic **Blackspots**. Emergencies: call **113**.`,
      link: [MO_GUI, { nhan: 'Trang Giới thiệu', nhanEn: 'About page', duong: TRANG.gioiThieu }],
      them: ['gui-y-kien', 'tra-cuu', 'dia-ban'],
    },
    {
      id: 'trang-that-gia',
      hoi: 'Làm sao biết đây là trang thật của công an?',
      tu: [
        ['official', 3], ['is this + official', 4],
        ['trang + có thật', 4], ['của công an thật', 4], ['công an thật không', 4], ['có phải trang công an', 4], ['thật + lừa đảo', 3], ['is this real', 4], ['is this site real', 4], ['official site', 4], ['fake site', 4], ['legit', 3],
        ['trang thật', 3], ['trang giả', 3], ['web giả', 3], ['giả mạo', 2], ['có phải lừa đảo không', 4], ['có đáng tin', 3],
        ['tin được không', 3], ['có an toàn không', 2], ['chính thức không', 3], ['trang chính thức', 4], ['web lừa đảo', 4],
      ],
      tru: ['gọi điện', 'nhắn tin', 'vneid'],
      mau: ['Đây có phải trang của công an thật không', 'Sao biết web này không phải lừa đảo', 'Trang này chính thống không', 'Có trang giả mạo nào không', 'Is this an official police website', 'Đây có phải web chính thức của công an không', 'Sao biết trang này không phải giả mạo', 'Trang này đáng tin không', 'Web có phải lừa đảo không', 'Web này có phải của công an thật không', 'Sao tôi biết trang này không phải lừa đảo'],
      dap: `Một vài dấu hiệu để bà con yên tâm:
- Trang **không bao giờ** hỏi mật khẩu, mã OTP ngân hàng, số tài khoản, và **không bao giờ** yêu cầu chuyển tiền.
- Gửi ý kiến, tra cứu đều **miễn phí**, không cần cài thêm ứng dụng nào.
- Chân trang ghi thông tin liên hệ của ${ten} và nhóm Zalo do đơn vị quản lý.

Còn nghi ngờ, bà con gọi trực ban **${trucBan}** để hỏi trực tiếp. Gặp trang nào đòi tiền hay đòi mã OTP mà xưng là công an — đó là trang giả.`,
      link: [GOI_TRUC_BAN],
      them: ['canh-giac-lua-dao', 'lien-he'],
    },
    {
      id: 'dia-ban',
      hoi: 'Trang này phục vụ địa bàn nào?',
      /* Địa danh lấy từ tham số DV — bàn giao cho đơn vị khác không phải sửa tệp này */
      tu: [
        ['địa bàn', 2], ['phường nào', 3], ['xã nào', 3], ['thuộc tỉnh nào', 4], ['thuộc thành phố nào', 4], ['tỉnh nào', 3],
        ['khu phố nào', 4], ['các khu phố', 4], ['những khu phố', 4], ['gồm những khu phố', 4], ['sáp nhập', 3], ['địa giới', 3],
        ['phục vụ ở đâu', 4], ['phục vụ khu vực nào', 4],
        [phuong, 2], [`${phuong} ở đâu`, 3], [`${phuong} thuộc`, 4],
        ...(DV.diaDanhCu ?? []).map((x) => [x, 3]),
        /* Tên khu phố của địa bàn — cũng lấy từ DV */
        ...(DV.khuPho ?? []).flatMap((x) => [[x, 3], [`khu phố ${x}`, 4]]),
        ['có thuộc phường', 4], ['thuộc phường mình', 4], ['thuộc phường này', 4], ['thuộc địa bàn', 4],
      ],
      tru: ['xảy ra ở', 'ngoài địa bàn', 'phường khác', 'bản đồ', 'trụ sở', 'số điện thoại', 'bao nhiêu tin', 'bao nhiêu vụ'],
      mau: ['Trang này phục vụ địa bàn nào', 'Phường mình gồm những khu phố nào', 'Nhà tôi có thuộc phường này không', 'Phường mới sáp nhập từ đâu', 'Địa bàn phường gồm những đâu', `${phuong} thuộc tỉnh nào`, 'Phường có những khu phố nào', 'Trang này của phường nào',
        ...(DV.diaDanhCu?.[0] ? [`${DV.diaDanhCu[0]} còn không`] : [])],
      dap: () => `Trang phục vụ **${phuong}, ${DV.province}**.${DV.lichSuDiaBan ? ` ${DV.lichSuDiaBan}` : ''}${coKhuPho ? `

Các khu phố: ${DV.khuPho.join(', ')}.` : ''}

Việc xảy ra ở nơi khác, bà con nên báo công an xã/phường nơi xảy ra vụ việc; khẩn cấp thì gọi **113** ở bất cứ đâu.`,
      them: ['ngoai-dia-ban', 'ban-do-an-ninh'],
    },
    {
      id: 'lien-he',
      hoi: 'Số điện thoại, địa chỉ liên hệ của công an phường?',
      hoiEn: 'How do I contact the ward police?',
      tu: [
        ['liên hệ', 2], ['số điện thoại công an phường', 4], ['số trực ban', 4], ['trực ban', 3], ['hotline', 3], ['số hotline', 4],
        ['email', 2], ['địa chỉ trụ sở', 4], ['trụ sở ở đâu', 4], ['trụ sở', 2], ['địa chỉ công an', 4], ['facebook', 1.5], ['fanpage', 4],
        ['trang facebook', 4], ['facebook + công an', 4], ['police station', 4], ['where + police', 3], ['email + công an', 4],
        [`${ten} ở đâu`, 4], ['công an phường ở đâu', 4], ['số điện thoại công an', 4], ['gọi công an phường', 4],
        ['trang web công an thành phố', 4], ['web công an thành phố', 4], ['web công an', 3], ['trang web công an', 4], ['website công an', 4],
        ['cổng thông tin', 3], ['contact', 3], ['phone number', 3], ['address', 2],
      ],
      tru: ['điền email', 'điền số', 'điền thông tin', 'không điền', 'phải điền', 'bắt buộc điền', 'nhập email', 'bỏ trống', 'để trống', 'xác nhận', 'xác thực', 'bắt buộc', 'shared', 'share my', 'my phone number', 'my number', 'hack', 'khẩn cấp', '113'],
      mau: ['Số điện thoại trực ban công an phường', 'Địa chỉ trụ sở công an phường', 'Liên hệ công an phường bằng cách nào', 'Email công an phường là gì', 'Fanpage của công an phường', 'Cho tôi xin số công an phường', 'How can I contact the ward police', 'Cho xin số điện thoại công an phường', 'Địa chỉ công an phường ở đâu', 'Email của công an phường', 'Facebook của công an phường', 'Liên hệ trực ban thế nào', `${ten} ở đâu`],
      dap: `**${ten}**
- Trực ban (24/24): **${trucBan}**
- Khẩn cấp: **${DV.emergency}**
- Email: ${DV.email}
- Địa chỉ: ${DV.address}${DV.gioLamViec ? `
- Giờ làm việc: ${DV.gioLamViec}` : ''}${coLichTiepDan ? `
- Lịch tiếp công dân: ${md(DV.lichTiepDan)}` : ''}

Facebook${coWeb ? `, trang web Công an ${DV.province}` : ''} và nhóm Zalo nằm ở **chân trang** (kéo xuống cuối trang)${coWeb ? ', hoặc bấm nút bên dưới' : ''}.`,
      dapEn: `**${ten}** — duty desk (24/7): **${trucBan}** · emergency: **${DV.emergency}** · email: ${DV.email} · address: ${DV.address}. Facebook${coWeb ? ', the city police website' : ''} and the Zalo group are in the page footer.`,
      link: [GOI_TRUC_BAN, ...(DV.facebookUrl ? [{ nhan: 'Facebook đơn vị', duong: DV.facebookUrl }] : []),
        ...(coWeb ? [{ nhan: `Trang web Công an ${DV.province}`, nhanEn: 'City police website', duong: DV.websiteUrl }] : [])],
      them: ['gio-lam-viec', 'nhom-zalo', 'den-tru-so'],
    },
    {
      id: 'gio-lam-viec',
      hoi: 'Giờ làm việc của công an phường?',
      hoiEn: 'Office hours?',
      tu: [
        ['tiếp dân', 3], ['có tiếp dân không', 4], ['giờ tiếp dân', 4], ['lịch tiếp dân', 4], ['tiếp công dân', 4], ['lịch tiếp công dân', 4], ['buổi trưa', 3], ['giờ trưa', 3], ['trưa', 2],
        ['chủ nhật', 3], ['thứ bảy', 3], ['có ai trực', 4], ['ai trực', 3], ['buổi tối có ai', 3], ['trực 24', 4],
        ['mấy giờ mở cửa', 4], ['mấy giờ làm việc', 4], ['có làm việc không', 3], ['giờ hành chính', 4], ['opening hours', 4], ['office hours', 4],
        ['giờ làm việc', 4], ['mấy giờ làm việc', 4], ['làm việc mấy giờ', 4], ['thứ bảy có làm', 4], ['thứ 7 có làm', 4], ['chủ nhật có làm', 4],
        ['ngày lễ', 2], ['mở cửa', 1.5], ['công an + mở cửa', 4], ['trụ sở + mở cửa', 4], ['phường + mở cửa', 4], ['nghỉ trưa', 3], ['office hours', 4], ['opening hours', 4], ['giờ hành chính', 3],
      ],
      mau: ['Giờ làm việc của công an phường', 'Mấy giờ công an phường mở cửa', 'Thứ bảy chủ nhật có làm việc không', 'Buổi trưa có tiếp dân không', 'Ngày lễ có người trực không', 'Tối có ai trực ở phường không', 'What are the office hours', 'Công an phường làm việc giờ nào', 'Thứ bảy có làm việc không', 'Mấy giờ nghỉ trưa', 'Buổi tối có ai trực không'],
      dap: () => `${DV.gioLamViec ? `**${DV.gioLamViec}**` : 'Giờ hành chính các ngày làm việc; trực ban 24/24.'}${coLichTiepDan ? `

Lịch tiếp công dân: **${md(DV.lichTiepDan)}**` : ''}

Ngoài giờ, bà con vẫn **gửi ý kiến trên trang bất cứ lúc nào** (hệ thống nhận 24/7) hoặc gọi trực ban **${trucBan}**. Khẩn cấp: **113**.`,
      dapEn: `${DV.gioLamViecEn || 'Working days, office hours; duty desk 24/7.'} You can send feedback on the website at any time. Duty desk: **${trucBan}**.`,
      link: [GOI_TRUC_BAN],
      them: ['lien-he', 'den-tru-so'],
    },
    {
      id: 'canh-sat-khu-vuc',
      hoi: 'Cảnh sát khu vực của khu phố tôi là ai?',
      hoiEn: 'Who is the neighbourhood police officer?',
      /* Đọc danh bạ trang Giới thiệu đang hiện (P151), lúc hỏi (P152). Không có thì nói chưa có,
         không đoán tên ai. Luôn nhắc: gọi điện là lộ số máy — muốn giữ kín thì gửi tin trên trang. */
      tu: [
        ['cảnh sát khu vực', 4], ['công an khu vực', 4], ['cskv', 4], ['phụ trách khu phố', 4], ['ai phụ trách', 3], ['công an khu phố', 3],
        ['cảnh sát phụ trách', 4], ['công an phụ trách', 4], ['số cảnh sát khu vực', 4],
        ['neighbourhood police', 4], ['neighborhood police', 4], ['police officer', 3], ['community police', 4],
      ],
      /* Khen, phàn nàn, nhắn cán bộ khu vực: chủ đề góp ý, khiếu nại, nhờ chuyển lời — không phải hỏi danh bạ */
      tru: ['khen', 'cảm ơn', 'biểu dương', 'thư khen', 'phàn nàn', 'khiếu nại', 'tố cáo', 'thái độ', 'hách dịch', 'nhũng nhiễu', 'vòi tiền',
        'gọi lại cho tôi', 'liên hệ lại', 'liên hệ tôi', 'chuyển lời', 'nhắn giúp'],
      mau: ['Cảnh sát khu vực của khu phố tôi là ai', 'Số điện thoại cảnh sát khu vực', 'Ai phụ trách khu phố tôi', 'Xin số công an khu vực',
        'Công an khu vực của khu phố là ai', 'Who is the neighbourhood police officer'],
      dap: (ngu) => phanCanhSat(ngu, false),
      dapEn: (ngu) => phanCanhSat(ngu, true),
      link: (ngu) => nutCanhSat(ngu),
      them: ['lien-he', 'gui-an-danh'],
    },
    {
      id: 'den-tru-so',
      hoi: 'Không biết dùng điện thoại thì báo thế nào?',
      tu: [
        ['mù chữ', 4],
        ['gặp trực tiếp', 4], ['gặp cán bộ', 3], ['lên đâu', 2.5],
        ['không dùng điện thoại', 4], ['điện thoại thông minh', 3], ['không có smartphone', 4], ['lớn tuổi', 2], ['ông bà', 2],
        ['không biết dùng', 4], ['không có điện thoại', 4], ['không có mạng', 2], ['không biết chữ', 4], ['người già', 2], ['người lớn tuổi', 2],
        ['mắt kém', 2], ['đến trực tiếp', 4], ['đến trụ sở', 4], ['lên công an phường', 4], ['ra công an', 3], ['nhập hộ', 4], ['làm giúp', 2], ['tại quầy', 3],
      ],
      mau: ['Không biết dùng điện thoại thì báo thế nào', 'Người già không biết chữ muốn trình báo', 'Đến trực tiếp trụ sở để báo được không', 'Nhờ cán bộ ghi giúp đơn được không', 'Muốn lên phường báo trực tiếp', 'Ông bà không biết dùng điện thoại thì báo sao', 'Không có điện thoại thông minh thì báo ở đâu', 'Đến trụ sở báo trực tiếp được không', 'Nhờ cán bộ nhập hộ được không', 'Ông bà tôi không biết dùng điện thoại thì báo kiểu gì', 'Có cần lên trụ sở không'],
      tru: ['không phải đến', 'không cần đến', 'khỏi đến', 'không phải ra', 'không cần ra', 'khỏi ra', 'không phải lên', 'không cần lên', 'nói được', 'nói thay', 'giọng nói', 'micro', 'nói vào'],
      dap: `Bà con **đến thẳng trụ sở ${ten}**: cán bộ tiếp dân nghe trình bày rồi **nhập hộ trên máy tại quầy**, in phiếu có **mã tra cứu** đưa bà con cầm về. Không cần điện thoại, không cần email.

Hoặc gọi trực ban **${trucBan}**. Người thân có thể giúp gửi trên điện thoại — xem nút **micro "Nói thay vì gõ"** và nút **chữ lớn** trên trang cho người mắt kém.`,
      link: [GOI_TRUC_BAN],
      them: ['lien-he', 'noi-thay-go', 'chu-lon'],
    },
    {
      id: 'nhom-zalo',
      hoi: 'Có nhóm Zalo của công an phường không?',
      tu: [['nhóm zalo', 4], ['zalo nhóm', 3], ['vào nhóm', 3], ['zalo công an', 3], ['zalo', 2], ['mã qr zalo', 4], ['quét mã vào nhóm', 4]],
      tru: ['mã xác minh', 'gửi mã', 'nhận mã', 'không nhận được'],
      mau: ['Nhóm Zalo của công an phường', 'Tham gia nhóm Zalo khu phố', 'Có nhóm Zalo an ninh không', 'Link vào nhóm Zalo', 'Xin vào nhóm Zalo phường', 'Có nhóm Zalo không', 'Vào nhóm Zalo khu phố thế nào', 'Link nhóm Zalo an ninh', 'Tham gia nhóm Zalo công an phường'],
      dap: () => `Có. Ở **chân trang** (kéo xuống cuối trang) có mã QR **${DV.zaloGroupName || 'nhóm Zalo'}** do ${ten} quản lý. Quét bằng camera điện thoại để vào nhóm${DV.zaloJoinUrl ? '; xem trên máy tính thì bấm thẳng vào khối đó hoặc nút bên dưới' : ''}.

Nhóm là nơi đơn vị thông báo tình hình an ninh trật tự và nhắc cảnh giác thủ đoạn lừa đảo mới. **Không dùng nhóm để gửi tố giác** — tố giác gửi ở mục **Gửi ý kiến** mới có mã tra cứu và được cán bộ theo dõi xử lý.`,
      link: () => (DV.zaloJoinUrl ? [{ nhan: 'Mở nhóm trên Zalo', duong: DV.zaloJoinUrl }] : []),
      them: ['gui-y-kien', 'tin-tuc'],
    },
    {
      id: 'mien-phi',
      hoi: 'Gửi ý kiến có mất phí không?',
      tu: [
        ['đóng tiền', 4], ['nộp tiền', 3], ['phải trả', 2.5], ['free', 3], ['service free', 4], ['cost', 3], ['pay', 2.5],
        ['tốn đồng nào', 4], ['mất đồng nào', 4], ['tốn xu nào', 4], ['đồng nào', 2.5], ['trả phí', 4], ['phí dịch vụ', 4], ['có phí không', 4], ['có miễn phí', 4], ['miễn phí không', 4], ['thu tiền', 1.5], ['thu tiền không', 4], ['có thu tiền', 4], ['trang + miễn phí', 4], ['gửi + miễn phí', 4], ['dùng + miễn phí', 4],['mất phí', 4], ['mất tiền', 3], ['tốn tiền', 4], ['có tốn tiền', 4], ['có mất tiền không', 4],
        ['có tốn phí', 4], ['is it free', 4], ['fee', 3], ['có thu phí', 4], ['lệ phí', 2], ['miễn phí', 1.5], ['trả tiền', 2], ['tốn phí', 4]],
      tru: ['tải nhạc', 'tải phim', 'nhạc', 'phim', 'game', 'wifi', 'khoá học', 'bị lừa', 'chuyển tiền', 'căn cước', 'tạm trú', 'thủ tục', 'tài khoản', 'link', 'giả danh', 'ngân hàng'],
      mau: ['Gửi phản ánh có mất tiền không', 'Dùng trang có tốn phí không', 'Có phải trả phí khi gửi tố giác không', 'Miễn phí không', 'Có thu tiền gì không', 'Is it free to report', 'Gửi có mất phí không', 'Có tốn tiền không', 'Báo tin có phải trả tiền không', 'Dịch vụ này miễn phí không'],
      dap: `**Hoàn toàn miễn phí.** Gửi ý kiến, tố giác, tra cứu, trao đổi với cán bộ đều không mất tiền, không cần tài khoản. Bà con chỉ tốn dung lượng mạng như khi lướt web.

Ai đòi tiền để "xử lý nhanh", "lấy lại tiền bị lừa" mà xưng là công an — đó là lừa đảo.`,
      them: ['canh-giac-lua-dao', 'gui-y-kien'],
    },
    {
      id: 'tai-khoan',
      hoi: 'Có cần đăng ký tài khoản không?',
      tu: [
        ['tạo tài khoản', 4], ['đăng ký tài khoản', 4], ['cần tài khoản', 4], ['need an account', 4], ['sign up', 4],
        ['tài khoản', 3], ['đăng ký tài khoản', 4], ['đăng nhập', 3], ['mật khẩu', 1.5], ['tạo tài khoản', 4], ['quên mật khẩu', 3],
        ['login', 3], ['sign up', 3], ['account', 3],
      ],
      tru: ['wifi', 'facebook', 'zalo', 'gmail', 'ngân hàng', 'vneid', 'định danh', 'otp'],
      mau: ['Có cần tạo tài khoản không', 'Phải đăng nhập mới gửi được à', 'Đăng ký tài khoản ở đâu', 'Không có tài khoản có gửi được không', 'Do I need an account', 'Có cần đăng nhập không', 'Phải tạo tài khoản mới gửi được à'],
      dap: `**Không cần.** Bà con gửi ý kiến và tra cứu **không cần tài khoản, không cần đăng nhập**. Mỗi ý kiến có **mã tra cứu** riêng để theo dõi.

Nút **Đăng nhập** chỉ dành cho cán bộ xử lý hồ sơ.`,
      them: ['gui-y-kien', 'tra-cuu'],
    },
    {
      id: 'cai-ung-dung',
      hoi: 'Có ứng dụng để cài lên điện thoại không?',
      tu: [
        ['ứng dụng', 2], ['tải app', 4], ['cài app', 4], ['tải ứng dụng', 4], ['có ứng dụng không', 4], ['is there an app', 4], ['cài đặt', 2], ['tải về máy', 2], ['màn hình chính', 4], ['thêm vào màn hình', 4],
        ['biểu tượng trên điện thoại', 4], ['cài lên điện thoại', 4], ['install', 3],
      ],
      tru: ['tự xưng', 'yêu cầu cài', 'bắt cài', 'gọi điện', 'người lạ', 'đường link', 'vay', 'đòi nợ', 'lừa', 'giả', 'vneid', 'phiếu', 'ảnh', 'zalo'],
      mau: ['Có ứng dụng điện thoại không', 'Tải app ở đâu', 'Cài trang lên màn hình chính', 'Có app trên App Store không', 'Thêm trang vào màn hình điện thoại', 'Is there a mobile app', 'Có app không', 'Tải ứng dụng ở đâu', 'Cài trang lên màn hình điện thoại', 'Có ứng dụng trên điện thoại không'],
      dap: `Không cần cài ứng dụng riêng — trang chạy ngay trên trình duyệt điện thoại. Muốn mở nhanh như ứng dụng:
- **Android (Chrome):** bấm dấu ⋮ góc trên → **Thêm vào Màn hình chính**.
- **iPhone/iPad (Safari):** bấm nút **Chia sẻ** → **Thêm vào Màn hình chính**.

Trên iPhone, muốn nhận thông báo khi cán bộ nhắn lúc đã đóng trang thì phải mở trang từ biểu tượng trên màn hình chính.`,
      them: ['thong-bao-tin-moi', 'huong-dan-su-dung'],
    },
    {
      id: 'ngon-ngu',
      hoi: 'Có tiếng Anh không?',
      hoiEn: 'Is there an English version?',
      tu: [
        ['tiếng hoa', 3], ['tiếng trung', 3], ['tiếng hàn', 3], ['tiếng nhật', 3],
        ['bản tiếng anh', 4], ['có tiếng anh', 4],
        ['tiếng anh', 4], ['english', 4], ['đổi ngôn ngữ', 4], ['ngôn ngữ', 3], ['người nước ngoài', 4], ['foreigner', 4],
        ['change language', 4], ['in english', 4], ['speak english', 4], ['translate', 3],
      ],
      tru: ['học', 'trung tâm', 'khoá học', 'lớp', 'dịch câu', 'dịch giúp', 'dịch sang', 'dịch bài', 'dịch đoạn', 'học tiếng anh', 'dạy tiếng anh'],
      mau: ['Có bản tiếng Anh không', 'Đổi ngôn ngữ ở đâu', 'Người nước ngoài có dùng được không', 'Do you speak English', 'Change language to English', 'Đổi sang tiếng Anh', 'Người nước ngoài dùng được không', 'Can I use English'],
      dap: `Có. Trang có **tiếng Việt** và **English** cho phần dành cho người dân. Bấm nút **English** ở đầu trang (trên điện thoại: trong menu ba gạch ở góc trên) để đổi; bấm **Tiếng Việt** để đổi lại.

Người nước ngoài sinh sống, làm việc trên địa bàn cũng gửi ý kiến, tố giác được như người Việt. Chatbox cũng hiểu một số câu hỏi tiếng Anh.`,
      dapEn: `Yes. The citizen pages are available in **Vietnamese** and **English**. Tap **English** at the top of the page (on phones: in the ☰ menu). Foreign residents can send feedback and crime reports just like Vietnamese citizens. I understand basic questions in English.`,
      them: ['gui-y-kien', 'tra-cuu'],
    },
    {
      id: 'chu-lon',
      hoi: 'Chữ nhỏ quá, phóng to thế nào?',
      tu: [
        ['chữ nhỏ', 4], ['chữ bé', 4], ['phóng to', 4], ['cỡ chữ', 4], ['chữ to', 3], ['mắt kém', 3], ['bigger text', 4], ['font size', 4],['chữ lớn', 4], ['chữ to', 4], ['chữ nhỏ', 4], ['phóng to', 3], ['mắt kém', 3], ['khó đọc', 3], ['cỡ chữ', 4], ['font chữ', 3], ['nhìn không rõ', 3]],
      mau: ['Chữ nhỏ quá khó đọc', 'Làm sao phóng to chữ', 'Tăng cỡ chữ', 'Người già đọc chữ không rõ', 'Chữ to hơn được không', 'Chữ nhỏ quá', 'Phóng to chữ thế nào', 'Làm chữ to hơn', 'Mắt kém đọc không rõ'],
      dap: `Bấm nút **Chữ lớn** (biểu tượng chữ **A**) ở đầu trang, cạnh nút đổi ngôn ngữ; trên điện thoại nút nằm trong **menu ba gạch** ở góc trên. Bấm lần nữa để tắt. Trang nhớ lựa chọn này cho lần sau.

Không muốn đọc chữ? Nhiều mục có nút **Nghe** (biểu tượng loa) để máy đọc to.`,
      them: ['doc-to', 'che-do-toi'],
    },
    {
      id: 'che-do-toi',
      hoi: 'Đổi giao diện tối, sáng ở đâu?',
      tu: [['chế độ tối', 4], ['giao diện tối', 4], ['nền tối', 4], ['nền đen', 3], ['dark mode', 4], ['giao diện sáng', 4], ['chói mắt', 3], ['mặt trăng', 3]],
      mau: ['Bật nền tối', 'Chế độ ban đêm', 'Màn hình sáng chói quá', 'Đổi giao diện tối', 'Tắt chế độ tối', 'Đổi nền tối', 'Bật chế độ tối', 'Màn hình sáng quá chói mắt', 'Chuyển giao diện sáng'],
      dap: `- **Máy tính:** bấm biểu tượng **mặt trăng / mặt trời** ở đầu trang.
- **Điện thoại:** mở **menu ba gạch** ở góc trên, chọn chế độ sáng/tối trong đó.`,
      them: ['chu-lon'],
    },
    {
      id: 'doc-to',
      hoi: 'Trang có đọc to nội dung không?',
      tu: [
        ['người mù', 3.5], ['đọc cho + nghe', 4],
        ['đọc cho nghe', 4], ['nghe đọc', 4], ['khiếm thị', 4], ['read aloud', 4],
        ['đọc to', 4], ['đọc cho nghe', 4], ['nghe đọc', 4], ['nút nghe', 4], ['nút loa', 4], ['khiếm thị', 4], ['không đọc được chữ', 4],
        ['giọng đọc', 3], ['nghe tin', 3], ['read aloud', 4],
      ],
      mau: ['Trang có đọc to nội dung không', 'Nghe đọc câu trả lời', 'Người khiếm thị dùng được không', 'Có chế độ đọc cho người mù không', 'Bật đọc thành tiếng', 'Trang có đọc to không', 'Nghe đọc nội dung', 'Người khiếm thị dùng thế nào', 'Đọc cho tôi nghe'],
      tru: ['mù chữ'],
      dap: `Có. Bấm nút **Nghe** (biểu tượng **loa**) để máy đọc to:
- Lời **cảnh giác lừa đảo** ở trang chủ
- Từng bài ở **Tin tức**, và nút nghe lần lượt các tiêu đề tin
- Trang **Bản đồ**, **Điểm đen**, khung **dự báo mưa**
- **Bước 2** khi gửi ý kiến: nghe lại nội dung hệ thống đã sắp xếp

Ngại gõ phím thì dùng nút **micro "Nói thay vì gõ"** ở bước 1.`,
      them: ['noi-thay-go', 'chu-lon'],
    },
    {
      id: 'huong-dan-su-dung',
      hoi: 'Xem hướng dẫn sử dụng trang ở đâu?',
      tu: [
        ['hướng dẫn từng bước', 4], ['từng bước', 3], ['có hướng dẫn', 3], ['hướng dẫn cách', 3], ['chỉ dẫn', 3], ['video hướng dẫn', 4], ['không biết bắt đầu', 4], ['bắt đầu từ đâu', 4],
        ['cách dùng trang', 4], ['chỉ cách dùng', 4], ['how to use', 4],
        ['hướng dẫn sử dụng', 4], ['cách dùng trang', 4], ['cách sử dụng', 4], ['xem lại hướng dẫn', 4], ['menu', 2], ['ba gạch', 3],
        ['các mục', 2], ['tìm không thấy', 2], ['nút ở đâu', 3], ['thanh dưới', 3], ['how to use', 4],
      ],
      tru: ['gửi ẩn danh', 'tra cứu', 'mã pin'],
      mau: ['Hướng dẫn sử dụng trang', 'Chỉ tôi cách dùng trang này', 'Không biết dùng trang này', 'Có video hướng dẫn không', 'Menu nằm ở đâu', 'How to use this website', 'Hướng dẫn sử dụng ở đâu', 'Chỉ tôi cách dùng trang', 'Dùng trang này thế nào'],
      dap: `Lần đầu vào trang có **vòng hướng dẫn từng bước**. Muốn xem lại: vào trang **Giới thiệu** → bấm **"Xem lại hướng dẫn sử dụng"**.

- **Điện thoại:** thanh dưới chân màn hình có Trang chủ, Gửi ý kiến, Tra cứu, Tin tức, Bản đồ; các mục khác (Điểm đen, Giới thiệu, đổi ngôn ngữ, chữ lớn, giao diện tối) nằm trong **menu ba gạch** góc trên.
- **Máy tính:** các mục nằm trên thanh đầu trang.`,
      link: [{ nhan: 'Trang Giới thiệu', duong: TRANG.gioiThieu }],
      them: ['gui-y-kien', 'tra-cuu'],
    },
    {
      id: 'so-lieu-trang-chu',
      hoi: 'Các con số ở trang chủ nghĩa là gì?',
      tu: [
        ['con số', 2], ['mấy con số', 4], ['các con số', 4], ['con số trên trang', 4], ['trang đầu', 2.5], ['trang chủ + số', 4], ['trang đầu + số', 4], ['số liệu', 3], ['số lượt', 3],['con số ở trang chủ', 4], ['số liệu trang chủ', 4], ['lượt truy cập', 4], ['ý kiến đã tiếp nhận', 4], ['ý kiến đã giải quyết', 4], ['ngày phục vụ', 4], ['thống kê', 2],
        ['bao nhiêu ý kiến', 4], ['tiếp nhận bao nhiêu', 4], ['giải quyết được bao nhiêu', 4], ['giải quyết bao nhiêu', 4], ['bao nhiêu lượt', 4]],
      tru: ['bản đồ', 'điểm đen'],
      mau: ['Các con số trên trang chủ là gì', 'Số ý kiến đã tiếp nhận ở trang chủ', 'Số liệu trên trang chủ có thật không', 'Thống kê trên trang đầu', 'Ngày phục vụ là gì', 'Số ở trang chủ là gì', 'Con số đã tiếp nhận nghĩa là sao', 'Thống kê trang chủ', 'Các con số trên trang chủ có thật không'],
      dap: () => kem(phanSoLieu(), `Khối số liệu ở trang chủ cho biết: số **ý kiến đã tiếp nhận**, số **ý kiến đã giải quyết**, **lượt bà con truy cập** và số **ngày phục vụ liên tục** của hệ thống. Chỉ là con số tổng, không hiện nội dung hay danh tính ai.

Muốn xem tình hình theo từng khu vực: trang **Bản đồ**.`),
      link: [{ nhan: 'Mở Bản đồ an ninh', duong: TRANG.banDo }],
      them: ['ban-do-an-ninh'],
    },

    /* ===================================================================== */
    /* GỬI Ý KIẾN                                                              */
    /* ===================================================================== */
    {
      id: 'gui-y-kien',
      hoi: 'Cách gửi ý kiến?',
      hoiEn: 'How do I send feedback or report something?',
      tu: [
        ['báo án', 3], ['online', 1.5], ['báo online', 4], ['gửi online', 4], ['báo qua mạng', 4], ['báo trực tuyến', 4], ['trực tuyến', 1.5], ['qua mạng', 1.5], ['không phải ra phường', 4], ['không cần ra phường', 4], ['khỏi ra phường', 4], ['không phải lên phường', 4], ['không cần lên phường', 4], ['không phải đến phường', 4], ['không cần đến phường', 4], ['không phải đến trụ sở', 4], ['không cần đến trụ sở', 4], ['ở nhà + báo', 3], ['báo tại nhà', 3],
        ['cách gửi', 4], ['gửi đơn', 3], ['gửi phản ánh', 3], ['trình báo', 3], ['how to report', 4], ['submit a report', 4],
        ['gửi ý kiến', 4], ['cách gửi', 3], ['gửi phản ánh', 4], ['gửi đơn', 3], ['nộp đơn', 3], ['viết đơn', 3], ['gửi kiến nghị', 4],
        ['báo cho công an', 3], ['báo công an', 3], ['trình báo', 3], ['làm đơn', 3], ['gửi tin', 2], ['các bước', 2], ['5 bước', 3], ['năm bước', 3],
        ['phản ánh ở đâu', 4], ['gửi như thế nào', 3], ['send feedback', 4], ['how to report', 4], ['report a crime', 4], ['make a report', 4], ['file a report', 4],
      ],
      tru: ['không biết viết', 'viết sao', 'viết thế nào', 'cách viết', 'tốn đồng', 'mất đồng', 'trả phí', 'có phí', 'thu tiền', 'sửa lại', 'sửa', 'không bị lộ', 'không lộ', 'ẩn danh', 'giấu tên', 'tốn tiền', 'mất phí', 'mất tiền', 'miễn phí', 'tốn phí', 'ẩn danh', 'mã pin', 'tra cứu', 'gửi nhầm', 'gửi lại', 'bổ sung'],
      mau: ['Cách gửi ý kiến', 'Làm sao báo tin cho công an qua mạng', 'Muốn phản ánh với công an phường', 'Gửi đơn trực tuyến thế nào', 'Tôi muốn trình báo trên mạng', 'Báo án qua web được không', 'Có thể báo công an mà không cần đến phường không', 'How do I submit a report', 'Gửi ý kiến thế nào', 'Báo công an qua mạng được không', 'Làm sao gửi phản ánh', 'Trình báo trực tuyến', 'Cách báo tin cho công an', 'Gửi đơn qua web', 'Tôi muốn phản ánh với công an thì làm sao', 'Làm đơn trình báo trên mạng thế nào', 'Báo tin cho công an qua web được không', 'Gửi kiến nghị cho phường'],
      dap: `Bấm **"Gửi ý kiến ngay"** ở trang chủ hoặc mục **Gửi ý kiến**, đi qua **5 bước**:
1. **Kể sự việc** — nêu thời gian, địa điểm, sự việc, người liên quan; không cần đúng chính tả hay dấu. Có nút micro nói thay gõ, nút chụp ảnh.
2. **Máy xem lại** — hệ thống sắp xếp lời kể, gợi ý nhóm và mức khẩn.
3. **Chọn loại việc** — 1 trong 4 nhóm.
4. **Cách liên hệ** — họ tên, số điện thoại (xác minh bằng mã 6 số); hoặc **gửi ẩn danh** nếu là tố giác.
5. **Kiểm lại và gửi** — nhận **mã tra cứu** và **mã PIN**.

Việc khẩn cấp đừng chờ — gọi **113**.`,
      dapEn: `Tap **Submit report** and follow **5 steps**: (1) describe what happened — when, where, what, who; you can speak instead of typing and add photos; (2) the system tidies your text and suggests a category; (3) choose 1 of 4 categories; (4) contact details — or turn on **"Report anonymously"** (crime reports only); (5) review and send. You get a **tracking code** and a **PIN**. Emergencies: call **113**.`,
      link: [MO_GUI],
      them: ['viet-noi-dung', 'gui-an-danh', 'chon-nhom'],
    },
    {
      id: 'viet-noi-dung',
      hoi: 'Nên viết nội dung thế nào cho rõ?',
      tu: [
        ['viết sao cho', 4], ['viết + dễ hiểu', 4],
        ['viết đơn sao', 4], ['viết sao cho đúng', 4], ['viết thế nào', 3], ['viết như thế nào', 3], ['không biết viết', 4], ['cách viết đơn', 4], ['cách viết nội dung', 4],
        ['cần cung cấp thông tin gì', 4], ['cung cấp những gì', 4], ['cung cấp + thông tin nào', 4], ['ghi gì', 3], ['what should i write', 4],
        ['viết gì', 3], ['viết như thế nào', 4], ['nội dung viết', 3], ['kể sự việc', 4], ['mô tả', 2], ['ghi những gì', 3], ['cần ghi gì', 4],
        ['viết không dấu', 4], ['gõ không dấu', 4], ['không bật bộ gõ', 4], ['bộ gõ', 3], ['không dấu', 2.5], ['sai chính tả', 4], ['không có dấu', 3], ['bao nhiêu chữ', 4], ['tối thiểu', 3], ['ít nhất bao nhiêu', 4], ['độ dài', 2],
      ],
      mau: ['Nên viết những gì vào nội dung', 'Viết nội dung sao cho rõ', 'Cần ghi thời gian địa điểm không', 'Không biết viết đơn thế nào', 'Mô tả sự việc ra sao', 'Viết dài hay ngắn', 'Viết nội dung thế nào cho rõ', 'Cần ghi những gì', 'Viết bao nhiêu chữ là đủ', 'Không biết viết sao', 'Gõ không dấu có được không', 'Nội dung tối thiểu bao nhiêu ký tự', 'Cần nêu những gì trong đơn'],
      tru: ['cv', 'xin việc', 'bài văn', 'thơ', 'email xin'],
      dap: `Bà con nên nêu rõ **4 điều**:
- **Thời gian** — ngày giờ xảy ra (hoặc "khoảng 8 giờ tối qua")
- **Địa điểm** — càng cụ thể càng tốt: số nhà, khu phố, gần chỗ nào
- **Sự việc** — chuyện gì đã xảy ra, diễn biến ra sao
- **Người liên quan** — đặc điểm nhận dạng, biển số xe (nếu biết)

**Không cần đúng chính tả hay dấu câu**, cứ kể như nói chuyện. Nội dung tối thiểu **10 ký tự**; gửi ẩn danh thì tối thiểu **50 ký tự** vì cán bộ không gọi lại hỏi thêm được. Đang gõ dở thì trang **tự lưu nháp**.`,
      link: [MO_GUI],
      them: ['noi-thay-go', 'dinh-kem-anh', 'noi-dung-chua-ro'],
    },
    {
      id: 'noi-thay-go',
      hoi: 'Nói thay vì gõ được không?',
      tu: [
        ['nói được không', 4], ['có nói được', 4], ['nói thay', 4], ['thu âm', 3], ['speak instead', 4], ['voice input', 4],
        ['nói thay vì gõ', 4], ['nút micro', 4], ['micro', 3], ['ghi âm', 3], ['nói vào máy', 4], ['đọc thay gõ', 4], ['không biết gõ', 4],
        ['ngại gõ', 4], ['giọng nói', 3], ['nhập bằng giọng nói', 4], ['voice', 3],
      ],
      tru: ['file ghi âm', 'đoạn ghi âm', 'bản ghi âm', 'ghi âm cuộc gọi', 'gửi kèm', 'đính kèm', 'video', 'đọc to', 'nghe đọc'],
      mau: ['Nói thay cho gõ được không', 'Nhập bằng giọng nói', 'Bấm micro để nói', 'Không biết gõ chữ thì sao', 'Đọc cho máy ghi', 'Có nói được không', 'Dùng giọng nói để nhập', 'Nút micro ở đâu', 'Tôi không biết gõ chữ'],
      dap: `Được. Ở **bước 1**, bấm nút **micro "Nói thay vì gõ"** rồi nói tiếng Việt, chữ tự hiện ra trong ô. Nói xong bấm lại nút để dừng; bà con xem lại và sửa chữ sai nếu có.

Nút dùng tính năng nhận giọng nói của trình duyệt (Chrome, Edge, Safari), cần có mạng; trình duyệt không hỗ trợ thì nút tự ẩn. Có thể chọn nói tiếng Việt hoặc tiếng Anh.

Nút này chỉ **chuyển lời nói thành chữ**; trang **chưa nhận file ghi âm** có sẵn — bà con giữ file gốc, cán bộ cần sẽ hỏi thêm.`,
      link: [MO_GUI],
      them: ['viet-noi-dung', 'doc-to'],
    },
    {
      id: 'dinh-kem-anh',
      hoi: 'Gửi kèm được mấy ảnh?',
      tu: [
        ['bn ảnh', 4], ['bn tấm', 4],
        ['ảnh + gps', 4], ['ảnh + lộ vị trí', 4],
        ['chụp được', 3], ['chụp + gửi kèm', 4], ['chụp + gửi', 3],
        ['photos', 3], ['send photos', 4], ['send pictures', 4], ['upload', 3],
        ['chụp hình', 4], ['gửi hình', 4], ['kèm hình', 4], ['mấy tấm', 4], ['bao nhiêu tấm', 4], ['gửi kèm', 2.5], ['hình chụp', 3], ['ảnh chụp', 3], ['up hình', 4], ['up ảnh', 4], ['attach photo', 4], ['picture', 3], ['pictures', 3], ['how many photos', 4],
        ['đính kèm ảnh', 4], ['gửi ảnh', 4], ['kèm ảnh', 4], ['chụp ảnh', 3], ['hình ảnh', 3], ['mấy ảnh', 4], ['bao nhiêu ảnh', 4], ['ảnh tối đa', 4],
        ['ảnh bằng chứng', 4], ['ảnh minh chứng', 4], ['tải ảnh lên', 4], ['ảnh quá nặng', 4], ['không tải được ảnh', 4], ['gps trong ảnh', 4], ['vị trí trong ảnh', 4], ['photo', 3],
      ],
      tru: ['audio', 'voice', 'ghi âm', 'âm thanh', 'video', 'clip', 'pdf', 'file word', 'bật gps', 'bật định vị', 'phiếu', 'qr', 'lưu ảnh'],
      mau: ['Gửi kèm ảnh thế nào', 'Đính kèm hình ảnh', 'Gửi được bao nhiêu ảnh', 'Ảnh quá nặng không tải lên được', 'Chụp hình gửi kèm đơn', 'Ảnh có bị lộ vị trí không', 'Can I attach photos', 'Gửi ảnh được không', 'Gửi được mấy tấm hình', 'Ảnh nặng quá không tải được', 'Chụp hình gửi kèm', 'Đính kèm ảnh ở đâu'],
      dap: `Ở **bước 1**, bà con đính kèm **tối đa 3 ảnh** (không bắt buộc): bấm **Chụp ảnh** để mở camera, hoặc **Thêm ảnh** để chọn ảnh có sẵn.
- Nhận JPG, PNG, WebP…, mỗi ảnh tới **25MB**; ảnh tự được nén nhẹ trước khi gửi.
- **Thông tin vị trí GPS trong ảnh tự động bị xoá** trước khi gửi.
- Mỗi ảnh được kiểm tra định dạng thật và lọc nội dung nhạy cảm.

Có đơn từ, quyết định, biên bản thì gửi dạng **tệp PDF/Word** ở mục **Tài liệu đính kèm** ngay bên dưới.`,
      link: [MO_GUI],
      them: ['dinh-kem-tai-lieu', 'gui-video', 'bo-sung-thong-tin'],
    },
    {
      id: 'dinh-kem-tai-lieu',
      hoi: 'Gửi kèm đơn, giấy tờ dạng PDF được không?',
      tu: [
        ['file pdf', 4], ['file word', 4], ['tệp', 2], ['giấy tờ đính kèm', 4], ['document', 3],
        ['tài liệu', 3], ['tài liệu đính kèm', 4], ['pdf', 4], ['file word', 4], ['tệp word', 4], ['tệp', 2], ['file', 2], ['giấy tờ', 2],
        ['gửi đơn kèm', 3], ['biên bản', 3], ['quyết định', 2], ['scan', 3],
      ],
      tru: ['in ra', 'máy in', 'in tài liệu', 'audio', 'voice', 'ghi âm', 'âm thanh', 'mp3', 'video', 'clip', 'mất giấy tờ', 'căn cước', 'thủ tục', 'rơi', 'đánh rơi'],
      mau: ['Gửi kèm file PDF', 'Đính kèm tài liệu Word', 'Gửi kèm giấy tờ scan', 'Tải file lên được không', 'Gửi file PDF được không', 'Đính kèm đơn bằng Word', 'Gửi kèm giấy tờ', 'Tải tài liệu lên'],
      dap: `Được. Ở **bước 1**, mục **Tài liệu đính kèm**: chọn **tệp PDF hoặc Word**, **tối đa 3 tệp**, mỗi tệp tới **10MB** (không bắt buộc).
- Hợp với đơn đã nộp, quyết định, biên bản — rõ hơn chụp ảnh từng trang.
- Tệp có macro không nhận; bà con lưu lại dạng PDF rồi gửi.
- Tệp được kiểm tra an toàn trước khi nhận.

Tệp nào hệ thống không nhận được sẽ hiện tên ngay ở màn hình gửi xong, kèm cách gửi lại.`,
      link: [MO_GUI],
      them: ['dinh-kem-anh', 'bo-sung-thong-tin'],
    },
    {
      id: 'gui-video',
      hoi: 'Gửi video, file ghi âm được không?',
      tu: [
        ['send audio', 4], ['audio file', 4], ['voice message', 4], ['gửi + tin nhắn thoại', 4],
        ['file ghi âm', 4], ['đoạn ghi âm', 4], ['bản ghi âm', 4], ['gửi ghi âm', 4], ['gửi kèm + ghi âm', 4], ['đính kèm + ghi âm', 4], ['ghi âm cuộc gọi', 3], ['ghi âm + gửi', 3.5], ['file âm thanh', 3], ['gửi + âm thanh', 4], ['gửi + audio', 4], ['file audio', 3], ['gửi + mp3', 4], ['tin nhắn thoại', 1.5], ['send video', 4], ['send a video', 4],
        ['video + nặng', 4], ['video + gửi không được', 4], ['video nặng', 4], ['clip nặng', 4], ['video dài', 3],
        ['quay video', 4], ['gửi clip', 4], ['video dài', 4], ['clip dài', 4],['video', 4], ['quay phim', 4], ['clip', 4], ['đoạn phim', 4], ['quay lại cảnh', 3], ['camera an ninh', 3], ['trích xuất camera', 4]],
      tru: ['tung', 'phát tán', 'riêng tư', 'tống tiền', 'đòi tiền', 'nóng', 'nhạy cảm', 'gọi video', 'video call', 'ghép mặt', 'đăng lên mạng', 'tung lên mạng', 'bị hack'],
      mau: ['Gửi file ghi âm được không', 'Gửi kèm bản ghi âm thế nào', 'Có ghi âm cuộc gọi đe doạ thì gửi sao', 'Gửi file âm thanh được không', 'Đính kèm đoạn ghi âm', 'Can I send a video', 'Gửi video được không', 'Đính kèm clip camera', 'Video nặng quá gửi không được', 'Gửi đoạn phim quay bằng điện thoại', 'Clip dài mấy phút thì gửi được', 'Clip dài quá gửi sao', 'Có quay video gửi được không', 'Gửi đoạn phim camera'],
      dap: `Hiện trang **chưa nhận video và file ghi âm** — chỉ nhận **ảnh** (tối đa 3) và **tệp PDF, Word**. Bà con:
- Video: chụp **ảnh** những khung hình quan trọng và mô tả kỹ trong lời kể.
- Ghi âm: nghe lại rồi ghi **những câu quan trọng** (ai nói, nói gì, lúc nào) vào lời kể.
- **Giữ lại file gốc**: cán bộ cần sẽ hỏi thêm trong **phòng trao đổi** (bằng mã PIN) hoặc liên hệ lại; bà con cũng có thể mang tới trụ sở ${ten}.`,
      them: ['dinh-kem-anh', 'phong-trao-doi', 'noi-thay-go'],
    },
    {
      id: 'gui-vi-tri',
      hoi: 'Gửi vị trí nơi xảy ra vụ việc thế nào?',
      tu: [
        ['bật gps', 4], ['gps', 2.5], ['bật định vị', 4],
        ['đánh dấu chỗ', 4], ['đánh dấu vị trí', 4], ['đánh dấu nơi', 4], ['đánh dấu + xảy ra', 4], ['chỗ xảy ra', 2.5], ['nơi xảy ra', 2.5], ['ghim vị trí', 4], ['chọn vị trí', 4],
        ['định vị', 4], ['chia sẻ vị trí', 4], ['toạ độ', 4], ['tọa độ', 4], ['location', 3], ['share location', 4],['gửi vị trí', 4], ['vị trí vụ việc', 4], ['định vị', 3], ['bản đồ vị trí', 3], ['toạ độ', 3], ['tọa độ', 3], ['chia sẻ vị trí', 4], ['location', 3]],
      tru: ['gps trong ảnh', 'ảnh'],
      mau: ['Gửi vị trí xảy ra vụ việc', 'Đánh dấu trên bản đồ chỗ xảy ra', 'Có cần bật định vị không', 'Chia sẻ vị trí hiện tại', 'Không muốn gửi vị trí nhà mình', 'Gửi vị trí thế nào', 'Đánh dấu chỗ xảy ra trên bản đồ', 'Chia sẻ định vị', 'Không bật được vị trí'],
      dap: `Ở **bước 1** có nút **"Gửi vị trí nơi xảy ra vụ việc"** (không bắt buộc). Giúp cán bộ tìm đúng chỗ, khỏi phải dò hỏi.

⚠️ **Chỉ bấm khi bà con đang đứng tại nơi xảy ra sự việc** — bấm ở nhà là gửi nhầm vị trí nhà mình. Bấm xong có thể **"Xem thử trên bản đồ"** để kiểm lại.`,
      link: [MO_GUI],
      them: ['viet-noi-dung', 'an-danh-an-toan'],
    },
    {
      id: 'muc-do-khan',
      hoi: 'Chọn mức độ khẩn cấp thế nào?',
      tu: [
        ['mức độ khẩn', 4], ['mức khẩn', 4], ['khẩn hay thường', 4], ['urgency', 4],
        ['mức độ khẩn cấp', 4], ['mức khẩn', 4], ['mức độ', 2], ['bình thường quan trọng khẩn cấp', 4], ['chọn khẩn cấp', 4],
        ['ưu tiên', 2], ['khẩn cấp là gì', 3], ['quan trọng', 2],
      ],
      mau: ['Chọn mức độ khẩn thế nào', 'Mức khẩn cấp nghĩa là gì', 'Chọn khẩn cấp có được xử lý nhanh hơn không', 'Không gấp thì chọn mức gì', 'Chọn mức khẩn thế nào', 'Việc gấp chọn mức nào', 'Mức độ khẩn cấp là gì', 'Không gấp thì chọn gì'],
      dap: `Ở bước 1 có 3 mức:
- **Bình thường** — việc không gấp (hạ tầng, môi trường, góp ý)
- **Quan trọng** — cần sớm quan tâm
- **Khẩn cấp** — cần xử lý ngay

Hệ thống cũng tự đánh giá mức khẩn từ lời kể; thấy khẩn sẽ hiện **băng đỏ kèm lý do**. Ý kiến khẩn cấp được **xếp lên đầu danh sách** của cán bộ.

⚠️ **Nếu đang có nguy hiểm thật, gọi ngay 113** thay vì chờ xử lý qua trang.`,
      them: ['buoc-phan-tich', 'so-khan-cap'],
    },
    {
      id: 'buoc-phan-tich',
      hoi: 'Bước 2 "Máy xem lại" làm gì?',
      tu: [
        ['tự xếp nhóm', 4], ['xếp nhóm', 3], ['tự chọn nhóm', 4], ['máy tự', 2.5], ['tự phân loại', 4], ['gợi ý nhóm', 4],
        ['bước 2', 4], ['máy xem lại', 4], ['phân tích', 3], ['hệ thống phân tích', 4], ['độ tin cậy', 4], ['từ khoá nhận diện', 4],
        ['tự phân loại', 4], ['phân loại tự động', 4], ['chuẩn hoá', 3], ['phân tích lại', 4], ['băng đỏ', 3],
      ],
      mau: ['Bước phân tích làm gì', 'Máy tự gợi ý nhóm có đúng không', 'Hệ thống tự sắp xếp nội dung của tôi', 'Bước 2 là gì', 'Bước máy xem lại là gì', 'Máy sắp xếp lại lời kể có đúng không', 'Hệ thống gợi ý nhóm sai', 'Bước 2 làm gì'],
      dap: `Ở **bước 2**, hệ thống đọc lời bà con kể và:
- **Sắp xếp lại cho rõ ràng** (bấm **Nghe** để nghe đọc to)
- **Gợi ý nhóm xử lý** và **chủ đề**, kèm độ tin cậy
- Chỉ ra **đúng cụm từ** nó bắt được, nên bà con thấy vì sao nó xếp như vậy
- Thấy khẩn cấp thì hiện **băng đỏ** kèm lý do

Việc này do **bộ từ khoá nghiệp vụ chạy ngay trong hệ thống** làm, không gửi nội dung ra ngoài. Chưa đúng ý thì bấm **Quay lại** sửa lời kể, hoặc chọn nhóm khác ở bước 3.`,
      them: ['chon-nhom', 'phan-loai-khong-dung-ai'],
    },
    {
      id: 'chon-nhom',
      hoi: 'Bốn nhóm xử lý khác nhau thế nào, chọn nhóm nào?',
      hoiEn: 'Which category should I choose?',
      tu: [
        ['gửi nhóm gì', 4], ['nhóm gì', 3], ['nhóm nào', 3], ['thuộc nhóm', 3],
        ['chọn nhóm', 4], ['chọn loại việc', 4], ['thuộc nhóm', 4], ['which category', 4], ['category', 3],
        ['chọn nhóm', 4], ['nhóm nào', 3], ['4 nhóm', 4], ['bốn nhóm', 4], ['loại việc', 3], ['nhóm xử lý', 4], ['chọn sai nhóm', 4],
        ['tố giác tin báo là gì', 4], ['phản ánh kiến nghị là gì', 4], ['đề xuất thắc mắc', 4], ['khiếu nại là gì', 3], ['category', 3],
      ],
      tru: ['tố cáo khác', 'khác nhau giữa tố giác'],
      mau: ['Chọn nhóm nào cho đúng', 'Bốn nhóm khác nhau thế nào', 'Việc này thuộc nhóm gì', 'Báo trộm thì chọn nhóm nào', 'Phản ánh tiếng ồn chọn nhóm gì', 'Chọn sai nhóm có sao không', 'Chọn nhóm nào', 'Không biết việc này thuộc nhóm nào', 'Báo trộm chọn nhóm gì', 'Báo tiếng ồn thì chọn nhóm nào', 'Chọn nhầm nhóm có sao không'],
      dap: `- **Tố giác tin báo** — việc có dấu hiệu tội phạm, vi phạm pháp luật: trộm cắp, cướp, ma tuý, đánh bạc, lừa đảo, đánh nhau, gây thương tích… **Nhóm duy nhất gửi ẩn danh được.**
- **Khiếu nại, tố cáo** — liên quan đến cán bộ, quy trình, thủ tục; không đồng ý với quyết định, hành vi của cơ quan, cán bộ.
- **Phản ánh, kiến nghị** — tình hình an ninh trật tự, tiếng ồn, lấn chiếm, tụ tập, vệ sinh… và kiến nghị tại địa phương.
- **Đề xuất, thắc mắc** — đề xuất giải pháp, hỏi thủ tục hành chính, góp ý.

Hệ thống **gợi ý sẵn** ở bước 3; chưa chắc thì cứ chọn theo gợi ý — cán bộ sẽ chuyển đúng nhóm khi xử lý.`,
      dapEn: `Category names on the form are in Vietnamese:
- **Tố giác tin báo** (crime report) — signs of a crime: theft, robbery, drugs, gambling, fraud, assault… The **only** category that can be anonymous.
- **Khiếu nại, tố cáo** (complaint / denunciation) — about officers, procedures or decisions.
- **Phản ánh, kiến nghị** (public order feedback) — noise, encroachment, gatherings, local issues.
- **Đề xuất, thắc mắc** (suggestion / question) — ideas, questions about procedures.
The system pre-selects the most likely category.`,
      them: ['to-giac-hay-to-cao', 'gui-an-danh', 'gui-y-kien'],
    },
    {
      id: 'to-giac-hay-to-cao',
      hoi: 'Tố giác và tố cáo khác nhau thế nào?',
      tu: [
        ['khiếu nại với tố cáo', 4], ['khiếu nại và tố cáo', 4], ['khiếu nại + tố cáo + khác', 4], ['tố giác + tố cáo', 4],
        ['tố giác và tố cáo', 4], ['tố giác khác tố cáo', 4], ['tố cáo khác', 4], ['khác nhau giữa tố giác', 4], ['tố cáo là gì', 4],
        ['tố giác là gì', 4], ['khiếu nại và tố cáo', 4], ['khiếu nại khác', 3],
      ],
      mau: ['Tố giác và tố cáo khác nhau thế nào', 'Khiếu nại khác tố cáo ở đâu', 'Khi nào gọi là tố giác', 'Phản ánh và kiến nghị khác gì nhau', 'Tố giác và tố cáo khác gì', 'Khiếu nại với tố cáo khác nhau sao', 'Khi nào là tố giác'],
      dap: `Hiểu đơn giản theo cách trang web chia nhóm:
- **Tố giác (tin báo)**: báo cho công an biết **việc có dấu hiệu tội phạm** do bất kỳ ai gây ra — trộm, cướp, ma tuý, lừa đảo, đánh người… → nhóm **Tố giác tin báo** (gửi ẩn danh được).
- **Tố cáo**: báo về **hành vi vi phạm của cán bộ, cơ quan** khi thi hành công vụ → nhóm **Khiếu nại, tố cáo**.
- **Khiếu nại**: **không đồng ý với quyết định, hành vi** của cơ quan, cán bộ **liên quan đến chính mình** và đề nghị xem xét lại → nhóm **Khiếu nại, tố cáo**.

Nhóm **Khiếu nại, tố cáo** cần họ tên và số điện thoại thật; chỉ nhóm Tố giác tin báo mới gửi ẩn danh được.`,
      them: ['chon-nhom', 'khieu-nai-can-bo'],
    },
    {
      id: 'thong-tin-lien-he',
      hoi: 'Bước 4 phải điền những gì?',
      tu: [
        ['không có số điện thoại', 4],
        ['điền email', 4], ['nhập email', 4], ['không điền', 3], ['bỏ trống', 3], ['để trống', 3], ['không ghi email', 4], ['email + bắt buộc', 4], ['số điện thoại + bắt buộc', 4], ['không điền số', 4],
        ['họ tên thật', 4], ['ghi tên thật', 4], ['có cần ghi tên', 4], ['phải ghi tên', 4], ['bước 4', 4],
        ['bước 4', 4], ['điền họ tên', 4], ['họ tên', 2], ['điền thông tin', 3], ['thông tin liên hệ', 4], ['bắt buộc điền', 3],
        ['có cần email', 4], ['không có email', 4], ['email có bắt buộc', 4], ['địa bàn xảy ra', 4], ['chọn địa bàn', 4],
      ],
      tru: ['xoá thông tin', 'lộ thông tin', 'bảo mật'],
      mau: ['Bước 4 phải điền gì', 'Có bắt buộc ghi họ tên không', 'Không ghi số điện thoại có được không', 'Email có bắt buộc không', 'Thông tin liên hệ để làm gì', 'Bước 4 điền gì', 'Có cần số điện thoại không', 'Phải điền email không'],
      dap: `Ở **bước 4 "Cách liên hệ"**:
- **Họ và tên**, **số điện thoại** — để cán bộ xác minh và báo kết quả. Số điện thoại được **xác minh bằng mã 6 số** gửi qua Zalo hoặc SMS.
- **Email** — **không bắt buộc**.
- **Địa bàn xảy ra vụ việc** — chọn trong danh sách (quét mã QR dán ở khu phố thì trang chọn sẵn).
- Ô xác minh **"Tôi không phải người máy"**.

Tố giác mà không muốn cho tên: bật **"Gửi ẩn danh"** — khi đó không cần họ tên, số điện thoại, email.`,
      link: [MO_GUI],
      them: ['xac-minh-so-dien-thoai', 'gui-an-danh', 'khong-phai-nguoi-may'],
    },
    {
      id: 'xac-minh-so-dien-thoai',
      hoi: 'Xác minh số điện thoại thế nào?',
      tu: [
        ['xác minh số điện thoại', 4], ['xác minh số', 4], ['mã xác minh', 4], ['mã xác nhận', 4], ['mã 6 số', 3], ['nhận mã', 3], ['gửi mã', 3],
        ['mã qua zalo', 4], ['mã qua sms', 4], ['tin nhắn verify', 4], ['verify', 3], ['otp', 3], ['bắt buộc xác minh', 4], ['tại sao phải xác minh', 4],
      ],
      tru: ['không thấy', 'chưa thấy', 'không gửi về', 'không về', 'chưa về', 'không gửi tới', 'không tới', 'ngân hàng', 'người lạ', 'lỡ cho', 'lỡ đưa', 'kẻ gian', 'lừa', 'không nhận được', 'chưa nhận được', 'không thấy mã', 'email', 'mã pin', 'mã tra cứu'],
      mau: ['Xác minh số điện thoại để làm gì', 'Mã xác minh gửi qua đâu', 'Sao phải xác minh số điện thoại', 'Mã xác minh qua Zalo hay tin nhắn', 'Xác minh số điện thoại thế nào', 'Mã xác minh gửi về đâu', 'Sao phải xác minh số', 'Nhập mã 6 số ở đâu'],
      dap: `Ở **bước 4**, nhập **số điện thoại di động** rồi bấm **gửi mã**: mã **6 số** về qua **Zalo** hoặc **tin nhắn SMS**; nhập mã vào ô bên dưới rồi bấm **Xác nhận**.
- Mã **hết hạn sau 5 phút**.
- **Mỗi máy và mỗi số xin tối đa 3 mã trong 1 giờ.**
- Ý kiến **có tên** phải xác minh số mới gửi được (trang ghi rõ khi bước này bắt buộc).

Lưu ý: tin nhắn hiện **tên người gửi** (tài khoản của đơn vị công an trên Zalo, hoặc "Verify" với SMS) — ai cầm điện thoại của bà con cũng thấy. Muốn kín: tố giác thì bật **"Gửi ẩn danh"** **trước khi** xin mã.`,
      them: ['khong-nhan-ma-xac-minh', 'gui-an-danh'],
    },
    {
      id: 'khong-nhan-ma-xac-minh',
      hoi: 'Không nhận được mã xác minh số điện thoại?',
      tu: [
        ['mã + không thấy', 4], ['zalo + không thấy', 4], ['zalo không có', 3],
        ['không gửi về', 4], ['không gửi tới', 4], ['không về máy', 4], ['mã + không gửi về', 4], ['mã + không về', 4], ['chẳng thấy mã', 4], ['không thấy gửi mã', 4],
        ['tin nhắn mã', 4], ['không thấy tin nhắn', 4], ['chưa thấy mã', 4], ['chưa thấy tin nhắn', 4], ['mã chưa về', 4], ['chưa có mã', 4], ['chờ mã', 4], ['mã chưa tới', 4],
        ['không nhận được mã', 4], ['chưa nhận được mã', 4], ['không thấy mã', 4], ['mã không về', 4], ['otp không về', 4], ['gửi lại mã', 4],
        ['không nhận được mã', 4], ['chưa nhận được mã', 4], ['không thấy mã', 4], ['mã không về', 4], ['không có mã', 3], ['mã không tới', 4],
        ['gửi lại mã', 4], ['hết hạn mã', 3], ['mã hết hạn', 4], ['nhập mã sai', 4], ['mã sai', 3], ['không nhận được tin nhắn', 4], ['zalo không có tin', 4],
      ],
      tru: ['email', 'mã tra cứu', 'mã pin'],
      mau: ['Không nhận được mã xác minh', 'Chờ lâu không thấy mã gửi về', 'Mã xác minh hết hạn', 'Gửi lại mã ở đâu', 'Zalo không thấy tin nhắn mã', 'Nhập mã báo sai', 'Không nhận được mã', 'Chờ mãi không thấy tin nhắn mã', 'Mã không về điện thoại', 'Gửi lại mã xác minh'],
      dap: `Bà con thử lần lượt:
1. Kiểm lại **số điện thoại** đã nhập đúng chưa (số di động).
2. Mã gửi qua **Zalo**: mở Zalo, xem tin nhắn từ tài khoản của đơn vị công an. Không thấy thì bấm **"Không nhận được qua Zalo? Gửi qua tin nhắn SMS"**.
3. Chờ hết đếm ngược rồi bấm **"Không nhận được mã? Gửi lại"**. Mã chỉ sống **5 phút**.
4. Mỗi máy và mỗi số xin **tối đa 3 mã trong 1 giờ** — quá thì đợi một lúc.

Hệ thống báo tạm chưa xác minh được số: **tố giác** vẫn gửi được dạng **ẩn danh** (không cần xác minh). Việc gấp gọi **113** hoặc trực ban **${trucBan}**.`,
      link: [GOI_TRUC_BAN],
      them: ['xac-minh-so-dien-thoai', 'gui-an-danh'],
    },
    {
      id: 'xac-thuc-email',
      hoi: 'Không nhận được mã qua email',
      tu: [
        ['xác nhận qua email', 4], ['xác nhận email', 4], ['email + xác nhận', 4], ['email + xác thực', 4], ['qua email', 2.5], ['xác minh email', 4], ['email + mã', 3],
        ['mã qua email', 4], ['mã email', 4], ['xác thực email', 4], ['email không nhận được', 4], ['không nhận được email', 4], ['chờ email', 4],
        ['kiểm tra email', 3], ['hộp thư', 2], ['mail không về', 4],
      ],
      mau: ['Có phải chờ mã qua email không', 'Email không nhận được thư xác nhận', 'Có cần xác thực email không', 'Email không có thư'],
      dap: `Bà con **KHÔNG cần chờ mã xác thực qua email** — trang không gửi mã về email. **Email là không bắt buộc**, điền hay bỏ trống đều được.

Mã 6 số dùng ở bước 4 là **mã xác minh số điện thoại**, gửi qua **Zalo** hoặc **tin nhắn SMS**.`,
      them: ['khong-nhan-ma-xac-minh', 'thong-tin-lien-he'],
    },
    {
      id: 'khong-phai-nguoi-may',
      hoi: 'Ô "Tôi không phải người máy" không tích được?',
      tu: [
        ['không phải robot', 4], ['ô + robot', 4], ['robot + bấm', 4], ['i am not a robot', 4], ['ô xác nhận', 3],
        ['captcha', 4], ['không tích được', 4],
        ['không phải người máy', 4], ['người máy', 3], ['captcha', 4], ['xác minh người máy', 4], ['ô xác minh', 4], ['không tích được', 4],
        ['tích xanh', 3], ['cloudflare', 4], ['xác minh thêm một lần', 4], ['xác minh lại', 3], ['robot check', 4],
      ],
      mau: ['Ô xác minh không phải người máy không hiện', 'Captcha lỗi', 'Sao bắt xác minh tôi không phải robot', 'Captcha không hiện', 'Bấm xác minh người máy mãi không được'],
      dap: `Ô này chặn máy tự động gửi tin rác. Thường nó **tự tích xanh sau vài giây**, bà con không phải chọn ảnh gì; xác minh một lần giữ được **6 giờ**.

Nếu mãi không tích:
- Tải lại trang, chờ thêm vài giây
- Đổi sang mạng khác (ví dụ tắt wifi, dùng 4G)
- Tắt phần mềm chặn quảng cáo

Trang hỏi **"Xác minh thêm một lần"** là vì mạng đang dùng vừa có nhiều ý kiến gửi lên (hay gặp khi dùng chung 4G, wifi công cộng): bấm vào ô, ý kiến tự gửi tiếp, nội dung vẫn giữ nguyên. Không qua được mà có việc gấp: gọi **113**.`,
      them: ['loi-khi-gui', 'gioi-han-gui'],
    },
    {
      id: 'xac-nhan-va-gui',
      hoi: 'Muốn sửa lại nội dung trước khi bấm gửi?',
      tu: [
        ['trước khi bấm gửi', 4], ['trước khi gửi', 4], ['xem lại', 3], ['xem lại toàn bộ', 4], ['kiểm tra lại', 3],
        ['bước 5', 4], ['bước cuối', 3], ['xác nhận thông tin', 4], ['sửa trước khi gửi', 4], ['quay lại sửa', 4], ['về bước nhập nội dung', 4],
        ['điều khoản', 3], ['tích đồng ý', 4], ['đồng ý điều khoản', 4], ['tố giác sai sự thật', 4], ['báo sai', 2],
      ],
      mau: ['Xem lại trước khi gửi', 'Sửa nội dung trước khi bấm gửi', 'Quay lại bước trước được không', 'Kiểm tra lại thông tin trước khi gửi', 'Sửa lại trước khi gửi', 'Xem lại nội dung trước khi gửi', 'Muốn quay lại bước trước', 'Kiểm tra lại rồi mới gửi'],
      dap: `Ở **bước 5 "Kiểm lại và gửi"**, bà con đọc lại lần cuối:
- Muốn sửa lời kể: bấm **"Về bước nhập nội dung"** — nhảy thẳng về bước 1 mà **giữ nguyên** mọi thứ đã nhập.
- Tích ô **đồng ý điều khoản** (cố ý tố giác sai sự thật có thể bị xử lý theo quy định pháp luật), rồi bấm **Gửi ý kiến**.

Gửi xong không sửa được nữa, nên kiểm kỹ ở bước này.`,
      them: ['sau-khi-gui', 'gui-nham'],
    },
    {
      id: 'sau-khi-gui',
      hoi: 'Gửi xong thì nhận được gì?',
      tu: [
        ['đã nhận được tin', 4], ['nhận được tin của tôi', 4], ['công an đã nhận', 4], ['biết + đã nhận', 4], ['có nhận được không', 3],
        ['sau khi gửi', 4], ['gửi xong được gì', 4], ['what happens after', 4],
        ['gửi xong', 4], ['sau khi gửi', 4], ['gửi thành công', 4], ['nhận được gì', 3], ['mã tra cứu và mã pin', 4], ['hai mã', 4],
        ['bước tiếp theo', 2], ['xong rồi làm gì', 4], ['what happens after', 4],
      ],
      tru: ['bổ sung', 'thêm chứng cứ', 'thêm ảnh', 'sửa', 'xoá', 'xóa', 'huỷ', 'hủy', 'rút', 'chỉnh', 'không nhận', 'mất'],
      mau: ['Gửi xong thì sao', 'Gửi thành công nhận được gì', 'Làm sao biết công an đã nhận được', 'Sau khi gửi phải làm gì tiếp', 'What happens after I submit', 'Gửi xong rồi làm gì', 'Gửi thành công thì nhận được gì', 'Làm sao biết đã gửi được'],
      dap: `Gửi xong, màn hình hiện **"Gửi ý kiến thành công!"** kèm **hai mã khác nhau**:
- **Mã tra cứu** (6 ký tự, ví dụ A3K9P2) — để **xem tiến độ** ở trang Tra cứu.
- **Mã PIN** (6 chữ số) — để vào **phòng trao đổi** với cán bộ. **Chỉ hiện một lần**, hệ thống không cấp lại được — ghi ra giấy hoặc chụp màn hình ngay.

Trang **tự tải về máy** một tấm **phiếu** (ảnh) có mã tra cứu và mã QR. Có ba nút: **Xem tiến độ ngay**, **Về trang chủ**, **Gửi ý kiến khác**.

Tin **ẩn danh** được cán bộ **kiểm duyệt** trước khi đưa vào xử lý (trạng thái "Chờ kiểm duyệt").`,
      dapEn: `After sending you get **two different codes**: a **tracking code** (6 characters) to follow progress on the **Track** page, and a **PIN** (6 digits) to enter the chat room with officers — the PIN is **shown only once** and cannot be re-issued, so write it down. A receipt image with a QR code downloads automatically.`,
      them: ['ma-pin', 'phieu-tra-cuu', 'tra-cuu'],
    },
    {
      id: 'phieu-tra-cuu',
      hoi: 'Phiếu mã tra cứu tải về nằm ở đâu?',
      tu: [
        ['tải phiếu', 4], ['phiếu nằm ở đâu', 4], ['lưu phiếu', 4], ['in phiếu', 4], ['được phiếu gì', 4], ['receipt', 4],
        ['phiếu', 3], ['phiếu tra cứu', 4], ['tải phiếu', 4], ['phiếu ở đâu', 4], ['ảnh phiếu', 4], ['tải về máy', 3], ['thư viện ảnh', 4],
        ['lưu ảnh qr', 4], ['tải qr', 4], ['in phiếu', 3], ['receipt', 3],
      ],
      tru: ['mã pin', 'quên mã pin'],
      mau: ['Tải phiếu tra cứu ở đâu', 'In phiếu được không', 'Phiếu tải về nằm ở thư mục nào', 'Chụp màn hình phiếu được không', 'Phiếu tải về ở đâu', 'Lưu phiếu mã tra cứu', 'Phiếu nằm trong thư mục nào'],
      dap: `Gửi xong, trang **tự tải về máy** một **phiếu** (ảnh PNG) có: mã tra cứu cỡ lớn, nhóm xử lý, ngày gửi và **mã QR** để quét xem kết quả.
- Điện thoại: phiếu nằm trong **thư viện ảnh** hoặc thư mục **Tải xuống**.
- Máy không tự tải: bấm nút **"Tải phiếu về máy"** (hoặc **"Tải QR"**) ở màn hình gửi xong.

Phiếu **không ghi mã PIN** — PIN phải tự ghi lại riêng.`,
      them: ['quet-qr', 'mat-ma-tra-cuu'],
    },
    {
      id: 'luu-nhap',
      hoi: 'Đang gõ dở tắt máy có mất nội dung không?',
      tu: [
        ['đóng tab', 4], ['lỡ đóng', 4], ['tắt tab', 4], ['nội dung còn không', 4],
        ['hết pin', 4], ['sập nguồn', 4], ['tắt máy', 2.5], ['mất bài', 4], ['mất chữ', 4], ['mất hết chữ', 4], ['đang viết', 2.5], ['viết dở', 4], ['tắt trình duyệt', 4], ['mở lại trang', 3], ['tải lại trang', 3], ['f5', 3], ['load lại', 3],
        ['gõ dở', 4], ['lưu nháp', 4], ['bản nháp', 4], ['draft', 4],
        ['gõ dở', 4], ['đang viết dở', 4], ['lưu nháp', 4], ['nháp', 3], ['tắt nhầm', 3], ['lỡ tắt', 4], ['mất nội dung', 4], ['khôi phục', 3],
        ['xoá và bắt đầu lại', 4], ['viết lại từ đầu', 4],
      ],
      mau: ['Đang viết dở có được lưu không', 'Tắt trang có mất nội dung không', 'Lỡ tắt trình duyệt có mất bài không', 'Hết pin điện thoại mất bài viết không', 'Đang viết dở tắt máy có mất không', 'Có lưu nháp không', 'Mở lại trang còn bài đang viết không', 'Tắt trình duyệt có mất chữ không'],
      dap: `Không mất. Nội dung đang gõ được **tự động lưu nháp** trên máy (giữ **24 giờ**). Lỡ tắt trình duyệt, vào lại trang Gửi ý kiến sẽ thấy báo **"Đã khôi phục nội dung bà con gõ dở lần trước"**.

Muốn bỏ nháp cũ: bấm **"Xoá và bắt đầu lại"**. Dùng máy chung thì nên xoá nháp khi không gửi nữa.`,
      them: ['mat-mang', 'gui-y-kien'],
    },
    {
      id: 'mat-mang',
      hoi: 'Đang gửi thì mất mạng thì sao?',
      tu: [
        ['wifi + chập chờn', 4], ['wifi yếu', 4], ['không biết + đi chưa', 3], ['gửi đi chưa', 3],
        ['mạng chập chờn', 4], ['bị treo', 3], ['gửi bị treo', 4], ['treo máy', 3], ['quay mãi', 3],
        ['rớt mạng', 4], ['mất wifi', 4], ['mất sóng', 4], ['hết mạng', 4], ['no internet', 4],
        ['mất mạng', 4], ['không có mạng', 3], ['rớt mạng', 4], ['mạng yếu', 3], ['tự gửi khi có mạng', 4], ['mã nhận kết quả', 4],
        ['nhận lại tin đã lưu', 4], ['tin đang chờ gửi', 4], ['xoá tin chờ', 4], ['offline', 3],
      ],
      mau: ['Đang gửi thì mất mạng', 'Rớt wifi khi đang gửi', 'Không biết đã gửi được chưa vì mất mạng', 'Rớt mạng giữa chừng', 'Mạng yếu gửi không được', 'Mất wifi khi đang gửi'],
      dap: `Bấm gửi lúc **mất mạng**, tin **được mã hoá và lưu tạm trên máy**, rồi **tự gửi ngay khi có mạng** — không phải điền lại. Gửi xong trang hiện mã tra cứu và PIN.

- Trang đưa một **mã nhận kết quả 6 số** — **ghi lại**. Tải lại trang hay đóng trình duyệt thì vào **Tra cứu** → ô **"Nhận lại tin đã lưu lúc mất mạng"**, nhập mã này để xem lại tin chờ hoặc mã tra cứu.
- Máy dùng chung mà không gửi nữa: bấm **"Xoá tin chờ"** ở thanh báo phía dưới.
- **Việc khẩn cấp đừng chờ — gọi ngay 113.**`,
      link: [MO_TRA_CUU],
      them: ['luu-nhap', 'loi-khi-gui'],
    },
    {
      id: 'gioi-han-gui',
      hoi: 'Một ngày gửi được bao nhiêu ý kiến?',
      tu: [
        ['tối đa mấy lần', 4], ['gửi tối đa', 4], ['mấy lần', 3], ['được gửi + mấy', 3],
        ['gửi được bao nhiêu', 4], ['giới hạn gửi', 4], ['limit', 3],
        ['gửi được bao nhiêu', 4], ['bao nhiêu lần', 3], ['gửi nhiều lần', 4], ['giới hạn gửi', 4], ['gửi liên tục', 4], ['phải chờ', 2],
        ['gửi quá nhanh', 4], ['mỗi ngày', 2], ['bao nhiêu tin', 3], ['gửi trùng', 3],
      ],
      tru: ['mã xác minh', 'mã'],
      mau: ['Một ngày được gửi mấy lần', 'Sao phải chờ mới gửi tiếp được', 'Giới hạn gửi bao nhiêu đơn', 'Một ngày gửi mấy lần', 'Gửi nhiều có bị chặn không', 'Sao bảo phải chờ mới gửi tiếp'],
      dap: `Để chống tin rác, mỗi thiết bị có giới hạn số tin trong một khoảng thời gian. Gửi quá dồn dập, trang sẽ báo **chờ một lúc** rồi gửi tiếp. Tin **ẩn danh**: mỗi thiết bị tối đa **2 tin trong 24 giờ**.

Có thêm thông tin cho việc đã gửi thì **đừng gửi tin mới trùng nội dung** — dùng **Bổ sung thông tin** trong phòng trao đổi (cần mã PIN), hoặc gọi trực ban **${trucBan}**.`,
      them: ['bo-sung-thong-tin', 'bi-tam-dung'],
    },
    {
      id: 'bi-tam-dung',
      hoi: 'Trang báo "Tạm dừng tiếp nhận từ thiết bị này"?',
      tu: [
        ['tạm ngưng', 4], ['tạm ngừng', 4], ['bị ngưng', 3], ['bị ngừng', 3], ['bị tạm dừng', 4], ['tạm dừng', 3], ['tạm khoá', 4], ['tạm khóa', 4], ['thiết bị bị', 2.5], ['máy bị chặn', 4], ['bị cấm', 3],
        ['tạm dừng tiếp nhận', 4], ['bị khoá', 4], ['bị khóa', 4], ['khoá nhầm', 4], ['khóa nhầm', 4], ['bị chặn gửi', 4], ['không cho gửi', 4],
        ['thiết bị bị khoá', 4], ['bị cấm gửi', 4], ['gỡ khoá', 4], ['mở khoá', 4], ['bị chặn', 3], ['blocked', 3],
      ],
      tru: ['từ nhạy cảm', 'viết có', 'nhạy cảm', 'chặn liên lạc', 'chặn zalo', 'chặn facebook', 'chuyển khoản', 'mua hàng', 'chửi', 'tục', 'phòng', 'nội dung', 'chat', 'ngôn từ', 'từ ngữ', 'thông báo'],
      mau: ['Thiết bị bị tạm dừng gửi', 'Bị khoá không gửi được nữa', 'Làm sao gỡ khoá thiết bị', 'Sao máy tôi bị chặn gửi', 'Máy tôi bị tạm dừng gửi', 'Bị khoá không gửi được', 'Tạm dừng tiếp nhận là sao', 'Gỡ khoá thiết bị thế nào'],
      dap: `Đây là **biện pháp tự động, có thời hạn**: hệ thống ghi nhận nội dung không phù hợp gửi từ thiết bị hoặc đường mạng này nên tạm dừng nhận một thời gian ngắn. Lệnh **tự hết hạn**, bà con có thể gửi lại sau.

Nếu bà con không gửi gì như vậy (máy dùng chung, máy ở tiệm dịch vụ, nhà mạng cấp chung địa chỉ…): bấm **"Bà con cho rằng bị khoá nhầm?"** → trình bày (ít nhất 10 chữ) → **Gửi khiếu nại**; cán bộ xem lại, nhầm thì máy được mở lại.

Việc gấp: gọi **113** hoặc trực ban **${trucBan}** — hai số này không bị ảnh hưởng.`,
      link: [GOI_TRUC_BAN],
      them: ['gioi-han-gui', 'lau-chua-xu-ly'],
    },
    {
      id: 'noi-dung-bi-chan',
      hoi: 'Bị báo "Nội dung chứa ngôn từ không phù hợp"?',
      tu: [
        ['từ nhạy cảm', 4], ['từ ngữ nhạy cảm', 4], ['nhạy cảm + bị chặn', 4], ['viết + bị chặn', 4],
        ['chửi tục', 4], ['có chửi', 3], ['dán vào bị chặn', 4], ['chửi + bị chặn', 4], ['tục + bị chặn', 4],
        ['nội dung bị chặn', 4], ['bị chặn vì', 4], ['chặn nội dung', 4], ['từ không phù hợp', 4],
        ['ngôn từ không phù hợp', 4], ['từ ngữ không phù hợp', 4], ['diễn đạt lịch sự', 4], ['từ tục', 4], ['chửi bậy', 3], ['nói tục', 3],
        ['bị chặn nội dung', 4], ['không cho gửi vì', 3], ['lời đe doạ có chửi', 4], ['trích lời chửi', 4],
      ],
      mau: ['Nội dung bị chặn vì từ ngữ', 'Trích lời chửi trong tin nhắn bị chặn', 'Từ ngữ không phù hợp là gì', 'Viết tục thì bị chặn à', 'Nội dung bị chặn vì ngôn từ', 'Trích lời chửi bị chặn', 'Báo từ ngữ không phù hợp', 'Tin nhắn đe doạ có từ tục dán vào bị chặn'],
      dap: `Trang chặn nội dung có từ ngữ thô tục, xúc phạm. Nếu bà con cần kể lại **lời người khác chửi bới, đe doạ** (ví dụ tin nhắn đòi nợ):
- Thay từ tục bằng lời mô tả: *"nhắn tin chửi bới, lăng mạ, đe doạ đánh"*.
- **Chụp màn hình tin nhắn** đó và **đính kèm ảnh** — cán bộ đọc được nguyên văn trong ảnh.

Rồi gửi lại bình thường.`,
      them: ['dinh-kem-anh', 'viet-noi-dung'],
    },
    {
      id: 'noi-dung-chua-ro',
      hoi: 'Trang bảo mô tả rõ hơn, không cho đi tiếp?',
      tu: [
        ['viết thêm', 3], ['thêm chi tiết', 4], ['bắt viết thêm', 4], ['yêu cầu viết thêm', 4], ['viết dài hơn', 4],
        ['mô tả rõ hơn', 4], ['không cho đi tiếp', 4], ['nội dung quá ngắn', 4], ['quá ngắn', 3],
        ['mô tả rõ hơn', 4], ['chưa hợp lệ', 4], ['không hợp lệ', 3], ['không cho đi tiếp', 4], ['không bấm được tiếp tục', 4], ['quá ngắn', 3],
        ['nội dung ngắn', 3], ['chưa đủ rõ', 4], ['không hiểu nội dung', 3],
      ],
      mau: ['Báo nội dung chưa rõ', 'Bảo viết thêm chi tiết', 'Nội dung quá ngắn', 'Không đi tiếp được vì nội dung', 'Bảo mô tả rõ hơn', 'Nội dung quá ngắn không đi tiếp được', 'Trang bảo nội dung chưa rõ', 'Viết thêm gì nữa'],
      dap: `Trang chưa cho đi tiếp khi lời kể **quá ngắn** (dưới 10 ký tự; ẩn danh dưới 50) hoặc **chưa nói được việc gì** — ví dụ chỉ ghi "tôi muốn trình báo" hay gõ ký tự lặp vô nghĩa.

Bà con thêm **thời gian, địa điểm, sự việc, người liên quan**. Ví dụ: *"Tối qua khoảng 10 giờ, ở khu phố gần nhà ông A có nhóm thanh niên tụ tập đánh nhau."*`,
      them: ['viet-noi-dung'],
    },
    {
      id: 'loi-khi-gui',
      hoi: 'Bấm gửi bị báo lỗi, trang không vào được?',
      tu: [
        ['hiện lỗi', 4], ['lỗi đỏ', 4],
        ['web lỗi', 4], ['trang lỗi', 4], ['bị lỗi', 3], ['gửi không được', 4], ['error', 3],
        ['báo lỗi', 3], ['bị lỗi', 3], ['lỗi khi gửi', 4], ['gửi không được', 4], ['không gửi được', 4], ['trang không vào được', 4],
        ['không vào được', 3], ['web lỗi', 4], ['trang trắng', 4], ['load mãi', 4], ['tải mãi', 3], ['quay mãi', 3], ['trang dự phòng', 4], ['web sập', 4],
        ['error', 3], ['not working', 4],
      ],
      tru: ['video', 'clip', 'trong phòng', 'phòng trao đổi', 'phòng chat', 'mã xác minh', 'người máy', 'ngôn từ', 'ảnh'],
      mau: ['Gửi bị lỗi', 'Bấm gửi không được', 'Trang báo lỗi máy chủ', 'Trang bị trắng', 'Web không vào được'],
      dap: `Bà con thử:
- **Đổi sang mạng khác** (tắt wifi dùng 4G, hoặc ngược lại), rồi **tải lại trang**.
- **Tắt phần mềm chặn quảng cáo**; dùng trình duyệt Chrome, Safari, Edge bản mới.
- Đang mất mạng: tin được **lưu trên máy và tự gửi khi có mạng**.

Khi máy chủ gặp sự cố, trang tự chuyển sang **trang dự phòng** có số **113** và số trực ban. Việc gấp đừng chờ: gọi **113** hoặc trực ban **${trucBan}**.`,
      link: [GOI_TRUC_BAN],
      them: ['mat-mang', 'khong-phai-nguoi-may'],
    },
    {
      id: 'gui-nham',
      hoi: 'Gửi nhầm, muốn sửa hoặc xoá ý kiến đã gửi?',
      tu: [
        ['gửi lộn', 4], ['ghi lộn', 4], ['chọn lộn', 4], ['gửi rồi + sửa', 4], ['đã gửi + sửa', 4],
        ['gửi hai lần', 4], ['gửi 2 lần', 4], ['gửi trùng', 4], ['trùng đơn', 4], ['gửi hai đơn', 4], ['gửi 2 đơn', 4], ['lỡ gửi', 3], ['bấm gửi hai lần', 4],
        ['gửi xong + sửa', 4], ['sửa lại được không', 4], ['đã gửi + sửa', 4], ['được sửa', 3],
        ['sửa nội dung đã gửi', 4], ['xoá ý kiến', 4], ['rút đơn', 4], ['rút lại', 3], ['huỷ đơn', 4], ['hủy đơn', 4],
        ['gửi nhầm', 4], ['sửa nội dung đã gửi', 4], ['sửa ý kiến', 4], ['sửa đơn', 4], ['xoá ý kiến', 4], ['xóa ý kiến', 4], ['xoá đơn', 4],
        ['huỷ đơn', 4], ['hủy đơn', 4], ['rút đơn', 4], ['thu hồi', 3], ['ghi sai', 3], ['viết sai', 3], ['nhầm nội dung', 4],
      ],
      tru: ['thông tin cá nhân', 'danh tính', 'mã'],
      mau: ['Gửi nhầm rồi muốn sửa', 'Xoá ý kiến đã gửi', 'Rút đơn đã gửi', 'Ghi sai thông tin trong đơn', 'Gửi nhầm muốn xoá', 'Sửa ý kiến đã gửi', 'Gửi trùng hai lần', 'Rút lại đơn đã gửi'],
      dap: `Ý kiến đã gửi **không tự sửa hay xoá được trên trang** (để giữ nguyên hồ sơ cho cán bộ xác minh). Bà con:
- **Bổ sung, đính chính**: vào **Tra cứu** → nhập mã → **phòng trao đổi** (mã PIN) → **"Bổ sung thông tin"** trong **72 giờ** đầu, hoặc nhắn cho cán bộ trong phòng.
- Hoặc gọi trực ban **${trucBan}**, đọc **mã tra cứu** để cán bộ xử lý.

Muốn **xoá thông tin cá nhân** (họ tên, số điện thoại): dùng mục **"Quyền đối với thông tin cá nhân"** ở trang Tra cứu.`,
      link: [MO_TRA_CUU, GOI_TRUC_BAN],
      them: ['bo-sung-thong-tin', 'xoa-thong-tin-ca-nhan'],
    },
    {
      id: 'gui-ho',
      hoi: 'Gửi giúp người khác được không?',
      tu: [
        ['báo giúp', 3], ['báo hộ', 4], ['gửi giúp', 4], ['gửi hộ', 4], ['thay mặt', 3], ['cho người khác', 4],
        ['gửi giúp', 4], ['gửi hộ', 4], ['báo hộ', 4], ['báo giúp', 4], ['thay người khác', 4], ['cho người khác', 3], ['nhờ người khác gửi', 4],
        ['gửi dùm', 4], ['báo dùm', 4], ['bố mẹ già', 3],
      ],
      mau: ['Gửi giúp người khác', 'Báo thay cho bố mẹ', 'Gửi hộ hàng xóm', 'Tôi báo thay người bị hại được không', 'Gửi giúp người khác được không', 'Báo hộ hàng xóm', 'Gửi thay cho bố mẹ', 'Báo giúp người già'],
      dap: `Được. Bà con cứ kể sự việc mình biết, kể cả việc xảy ra với người khác. Phần **liên hệ ở bước 4** điền thông tin của **chính người gửi** — người cán bộ sẽ liên hệ lại; trong lời kể ghi rõ bà con gửi giúp ai, quan hệ thế nào.

Người không dùng được điện thoại cũng có thể **đến trụ sở** để cán bộ nhập hộ, in phiếu mã tra cứu.`,
      them: ['den-tru-so', 'gui-y-kien'],
    },
    {
      id: 'ngoai-dia-ban',
      hoi: 'Việc xảy ra ở phường khác có gửi được không?',
      tu: [
        ['ở + gửi qua đây', 4], ['gửi qua đây được không', 4], ['qua đây được không', 3], ['sống ở', 2],
        ['xảy ra ở + khác', 4], ['ở nơi khác', 4], ['tỉnh khác', 4],
        ['phường khác', 4], ['xã khác', 4], ['ngoài địa bàn', 4], ['nơi khác', 3], ['tỉnh khác', 4], [`không ở ${phuong}`, 4], ['không thuộc phường', 4],
        ['quận khác', 4], ['ở chỗ khác', 3], ['thẩm quyền', 3], ['ngoài thẩm quyền', 4],
        ['báo ở đây được không', 3], ['có báo ở đây', 3], ['báo ở đây được', 2.5], ['báo qua đây', 3], ['báo bên này', 3], ['thành phố khác', 4],
        ['địa phương khác', 4], ['ngoài phường', 4], ['không phải phường', 3],
        /* Một mình tên địa danh không đủ trả lời ("giá thuê nhà ở quận 1"): cần thêm ý "báo ở đây được không" */
        ...DIA_DANH_KHAC.map((x) => [x, 1.5]),
      ],
      mau: ['Việc ở phường khác báo đây được không', 'Tôi ở tỉnh khác gửi qua đây được không', 'Xảy ra ở nơi khác thì báo đâu', 'Không thuộc phường này có gửi được không', 'Việc ở phường khác gửi được không', 'Tôi ở quận khác có báo qua đây được không', 'Xảy ra ở tỉnh khác thì báo đâu'],
      dap: `Trang này do **${ten}** tiếp nhận cho địa bàn **${phuong}**. Việc xảy ra ở nơi khác, bà con nên **báo công an xã/phường nơi xảy ra vụ việc** để được giải quyết nhanh. Gửi qua đây, việc không thuộc thẩm quyền có thể bị **từ chối kèm lý do**.

Khẩn cấp thì gọi **113** — ở đâu cũng gọi được.`,
      them: ['dia-ban', 'bi-tu-choi'],
    },

    /* ===================================================================== */
    /* ẨN DANH & BẢO MẬT                                                       */
    /* ===================================================================== */
    {
      id: 'gui-an-danh',
      hoi: 'Gửi ẩn danh thế nào?',
      hoiEn: 'Can I report anonymously?',
      tu: [
        ['không bị lộ', 4], ['mà không lộ', 4], ['không để lộ', 4], ['giấu danh tính', 4], ['report anonymously', 4],
        ['gửi ẩn danh', 4], ['ẩn danh', 4], ['giấu tên', 4], ['không cần tên', 4], ['không để lại tên', 4], ['không muốn cho biết tên', 4],
        ['không khai tên', 4], ['giữ kín danh tính', 4], ['gửi kín', 4], ['không cần số điện thoại', 3], ['anonymous', 4], ['anonymously', 4],
        ['without my name', 4],
        ['lộ tên', 4], ['không muốn + tên', 3], ['không ghi tên', 4], ['không để tên', 4], ['không cho biết tên', 4],
      ],
      tru: ['có ai biết', 'ai biết được', 'who i am', 'identify', 'trace', 'biết tôi là ai', 'biết người gửi', 'biết danh tính', 'tìm ra', 'dò ra', 'ip', 'liên hệ', 'liên lạc', 'có an toàn', 'có lộ', 'truy ra', 'không liên lạc', 'trao đổi'],
      mau: ['Gửi ẩn danh thế nào', 'Không muốn ghi tên', 'Báo mà giấu danh tính', 'Tố giác không cần để tên', 'Can I report without my name', 'Báo mà không ghi tên', 'Giấu tên khi tố giác', 'Không muốn để lộ danh tính', 'Tố giác mà không muốn lộ tên được không', 'Báo tin không cần để lại số điện thoại', 'Có gửi kín được không'],
      dap: `Ở **bước 4**, bật công tắc **"Gửi ẩn danh"** — khi đó **không cần họ tên, số điện thoại, email**, cũng không phải xác minh số. Chỉ áp dụng cho nhóm **Tố giác tin báo**.

Quy định khi gửi ẩn danh:
- Nội dung **ít nhất 50 ký tự** — nêu rõ thời gian, địa điểm, đối tượng.
- Tin được **cán bộ kiểm duyệt** trước khi đưa vào xử lý.
- Mỗi thiết bị tối đa **2 tin ẩn danh trong 24 giờ**.

Bà con **vẫn nhận mã tra cứu và mã PIN** để theo dõi và trao đổi với cán bộ — **cán bộ không thể xem danh tính** người gửi ẩn danh. Muốn ẩn danh thì bật **trước**, đừng xin mã xác minh số điện thoại.`,
      dapEn: `Yes — for **crime reports** only. At step 4, turn on **"Report anonymously"**: no name, phone or email needed. The text must be **at least 50 characters**; anonymous reports are screened by an officer first; at most **2 anonymous reports per device in 24 hours**. You still get a **tracking code and a PIN**, and officers **cannot see** who sent it. Switch anonymous on **before** requesting any phone verification code.`,
      link: [MO_GUI],
      them: ['an-danh-an-toan', 'phong-trao-doi', 'so-bi-tra-thu'],
    },
    {
      id: 'an-danh-an-toan',
      hoi: 'Gửi ẩn danh có bị truy ra không?',
      tu: [
        ['có ai biết', 4], ['ai biết được', 4], ['ẩn danh + ai biết', 4], ['see who i am', 4], ['know who i am', 4], ['who i am', 3], ['identify me', 4], ['trace me', 4],
        ['biết tôi là ai', 4], ['biết người gửi', 4], ['biết danh tính', 4], ['có biết tên', 3], ['tìm ra tôi', 4], ['lần ra tôi', 4], ['dò ra', 3], ['truy vết', 3], ['ẩn danh + ip', 4],
        ['ẩn danh + liên hệ', 4], ['ẩn danh + liên lạc', 4],
        ['ẩn danh có an toàn', 4], ['ẩn danh có lộ', 4], ['ẩn danh có bị', 4], ['truy ra', 4], ['lần ra', 4], ['biết ai gửi', 4], ['biết là tôi', 4],
        ['lộ danh tính', 4], ['có bị phát hiện', 4], ['ẩn danh thật không', 4], ['kín thật', 4], ['ẩn danh mà vẫn', 3], ['ẩn danh thì liên lạc', 4], ['ẩn danh không liên lạc', 4],
      ],
      mau: ['Ẩn danh có bị lộ không', 'Gửi ẩn danh có truy ra được không', 'Ẩn danh thì cán bộ có biết tôi không', 'Ẩn danh có an toàn không', 'Ẩn danh thì liên lạc lại bằng cách nào', 'Ẩn danh có bị truy ra không', 'Gửi ẩn danh có lộ không', 'Ẩn danh thì cán bộ liên hệ sao', 'Ẩn danh có thật sự kín không', 'Gửi ẩn danh cán bộ có biết tôi là ai không', 'Ẩn danh có thật sự an toàn không', 'Ẩn danh thì cán bộ liên lạc với tôi kiểu gì'],
      dap: `Tin ẩn danh **không thu thập họ tên, số điện thoại, email**, và **cán bộ không thể xem danh tính** người gửi. Ẩn danh **không có nghĩa là mất liên lạc**: bà con vẫn có **mã PIN** để vào **phòng trao đổi** — cán bộ hỏi thêm, bà con trả lời, không ai biết bà con là ai.

Để kín hơn nữa:
- **Đừng tự kể chi tiết lộ ra mình** trong lời kể ("tôi là chủ quán bên cạnh…").
- **Bật "Gửi ẩn danh" trước**, đừng xin mã xác minh số điện thoại — Zalo và nhà mạng ghi lại số và giờ nhận mã.
- Ảnh đã tự xoá vị trí GPS, nhưng **nội dung ảnh** vẫn có thể cho thấy chỗ chụp.
- Dùng máy chung thì xoá danh sách mã đã lưu ở trang Tra cứu sau khi xong.`,
      them: ['gui-an-danh', 'phong-trao-doi', 'so-bi-tra-thu'],
    },
    {
      id: 'bao-mat-thong-tin',
      hoi: 'Thông tin của tôi có bị lộ không?',
      hoiEn: 'Is my information safe?',
      tu: [
        ['shared with', 4], ['share my', 4], ['be shared', 4], ['is shared', 4], ['my phone number', 3], ['my number', 3],
        ['bị lộ', 4], ['lộ thông tin', 4], ['bảo mật', 3], ['bảo vệ thông tin', 4], ['thông tin cá nhân', 3], ['an toàn không', 2],
        ['mã hoá', 3], ['mã hóa', 3], ['dữ liệu của tôi', 4], ['ai biết', 2], ['bị lộ số điện thoại', 4], ['privacy', 4], ['is my data safe', 4],
        ['information safe', 4], ['data safe', 4], ['my information', 3], ['my data', 3],
      ],
      tru: ['ẩn danh', 'xoá', 'xóa', 'trợ lý', 'chatbox'],
      mau: ['Thông tin cá nhân có được bảo mật không', 'Số điện thoại tôi có bị lộ không', 'Dữ liệu được bảo vệ thế nào', 'Có ai bán thông tin của tôi không', 'Is my data safe', 'Thông tin của tôi có bị lộ không', 'Số điện thoại có bị công khai không', 'Dữ liệu cá nhân được bảo vệ thế nào'],
      dap: `Thông tin của bà con được bảo vệ nhiều lớp:
- **Họ tên, số điện thoại được mã hoá** (chuẩn AES-256) trước khi lưu — kể cả cơ sở dữ liệu bị xâm nhập cũng không đọc được.
- Cán bộ chỉ thấy tên **che sẵn** (dạng Nguyễn V\\*\\*\\* A\\*\\*); muốn xem đầy đủ phải bấm nút và **hệ thống ghi nhật ký** ai xem, lúc nào.
- **Ảnh tự xoá vị trí GPS** trước khi gửi.
- Nội dung được phân loại **ngay trong hệ thống**, **KHÔNG gửi sang dịch vụ AI bên ngoài**.
- Dữ liệu chỉ phục vụ tiếp nhận, xử lý; không dùng cho mục đích khác.

Chi tiết: trang **Chính sách bảo mật**.`,
      dapEn: `Names and phone numbers are **encrypted (AES-256)** before storage; officers see masked names and every full view is **logged**; photo GPS data is removed; content is classified **inside the system** and **not sent to any outside AI service**. See the **Privacy policy** page.`,
      link: [{ nhan: 'Chính sách bảo mật', nhanEn: 'Privacy policy', duong: TRANG.baoMat }],
      them: ['ai-xem-duoc', 'xoa-thong-tin-ca-nhan', 'gui-an-danh'],
    },
    {
      id: 'ai-xem-duoc',
      hoi: 'Ai được xem ý kiến của tôi?',
      tu: [
        ['người bị tố', 4], ['người bị tôi tố', 4], ['bị tôi tố', 4], ['đối tượng + xem', 4], ['đối tượng + biết', 4], ['xem được đơn', 3], ['đọc được đơn', 4], ['đọc được nội dung', 4], ['ai có quyền', 4], ['có quyền xem', 4], ['có quyền đọc', 4],
        ['người tôi tố giác', 4], ['biết tôi báo', 4], ['có biết tôi', 3], ['biết ai báo', 4],
        ['cán bộ có biết', 3], ['biết số điện thoại', 4], ['biết tên tôi', 4], ['thấy số điện thoại', 4], ['thấy tên tôi', 4], ['người bị tố cáo có biết', 4], ['who can see', 4], ['who reads', 4],
        ['ai được xem', 4], ['ai xem được', 4], ['ai đọc', 3], ['cán bộ nào xem', 4], ['ai biết nội dung', 4], ['người bị tố giác có biết', 4],
        ['ai thấy', 3], ['công khai không', 3], ['có công khai', 3],
      ],
      mau: ['Ai xem được đơn của tôi', 'Người bị tố có biết ai tố không', 'Cán bộ nào đọc được nội dung', 'Đơn có bị công khai không', 'Who can see my report', 'Ai có quyền đọc ý kiến', 'Người bị tố giác có biết không', 'Cán bộ nào đọc được'],
      tru: ['máy ai', 'trí tuệ nhân tạo', 'chatgpt', 'gemini', 'google'],
      dap: `Chỉ **cán bộ Công an có thẩm quyền**, sau khi đăng nhập. Danh tính bà con **che sẵn** trên màn hình; mỗi lần cán bộ xem đầy đủ đều **bị ghi nhật ký** (ai xem, lúc nào). Ý kiến **ẩn danh**: cán bộ **không thể** xem danh tính.

Nội dung ý kiến **không công khai** ở đâu cả. Trang **Bản đồ** chỉ hiện **số lượng tin theo địa bàn** — không hiện nội dung, không hiện ai đã báo. Danh tính người tố giác được giữ bí mật trong suốt quá trình xác minh, xử lý.`,
      them: ['bao-mat-thong-tin', 'so-bi-tra-thu'],
    },
    {
      id: 'so-bi-tra-thu',
      hoi: 'Tôi sợ bị trả thù khi tố giác',
      tu: [
        ['sợ + biết tôi báo', 5], ['sợ + nó biết', 4],
        ['sợ đối tượng', 4], ['tìm đến nhà', 4], ['sợ + tìm đến', 4], ['sợ bị', 2],
        ['sợ nó biết', 4], ['sợ họ biết', 4], ['sợ bị phát hiện', 4], ['revenge', 4], ['retaliation', 4],
        ['trả thù', 4], ['bị trả thù', 4], ['sợ bị trả thù', 4], ['sợ bị lộ', 4], ['sợ bị biết', 4], ['sợ liên luỵ', 4], ['sợ liên lụy', 4],
        ['bị đe doạ vì tố giác', 4], ['sợ phiền phức', 3], ['ngại tố giác', 4], ['không dám báo', 4], ['sợ quá', 2],
      ],
      mau: ['Sợ bị trả thù', 'Sợ nó biết tôi báo', 'Báo xong bị đe doạ thì sao', 'Lo bị trù dập', 'Không dám báo vì sợ', 'Lo bị trả đũa', 'Sợ đối tượng biết tôi báo'],
      dap: `Bà con hoàn toàn có thể báo mà **không để lộ mình**:
- Nhóm **Tố giác tin báo** cho **gửi ẩn danh**: không tên, không số điện thoại; cán bộ **không xem được danh tính**.
- Vẫn trao đổi thêm với cán bộ bằng **mã PIN** mà không lộ mình là ai.
- Gửi có tên thì danh tính được **giữ bí mật** trong suốt quá trình xác minh, xử lý; mọi lượt xem danh tính đều bị ghi nhật ký.

Pháp luật có quy định **bảo vệ người tố giác**. Bị đe doạ, uy hiếp vì đã tố giác: gọi ngay **113** hoặc trực ban **${trucBan}**.`,
      link: [MO_GUI],
      them: ['gui-an-danh', 'an-danh-an-toan'],
    },
    {
      id: 'xoa-thong-tin-ca-nhan',
      hoi: 'Tôi muốn xoá thông tin cá nhân',
      hoiEn: 'How do I delete my personal data?',
      tu: [
        ['xoá dữ liệu', 4], ['xoá hết dữ liệu', 4], ['xoá + dữ liệu', 4], ['xóa + dữ liệu', 4],
        ['xoá thông tin cá nhân', 4], ['xóa thông tin cá nhân', 4], ['xoá dữ liệu', 4], ['xóa dữ liệu', 4], ['xoá số điện thoại', 4], ['xoá họ tên', 4],
        ['quyền đối với thông tin', 4], ['nghị định 13', 4], ['yêu cầu xoá', 4], ['rút thông tin', 4], ['delete my data', 4], ['delete my information', 4],
        ['delete + data', 4], ['delete + information', 4], ['remove + data', 4], ['personal data', 3],
      ],
      mau: ['Xoá thông tin cá nhân', 'Yêu cầu xoá dữ liệu của tôi', 'Rút lại thông tin cá nhân', 'Yêu cầu xoá dữ liệu', 'Xoá số điện thoại đã khai', 'Quyền đối với dữ liệu cá nhân'],
      dap: `Vào **Tra cứu** → nhập mã → kéo xuống **"Quyền đối với thông tin cá nhân của bà con"** → **"Yêu cầu xoá thông tin cá nhân"** (theo Nghị định 13/2023/NĐ-CP).
- Hệ thống **xoá họ tên, số điện thoại, email**; **giữ lại nội dung** ý kiến ở dạng không còn danh tính.
- Ảnh, giấy tờ gửi kèm được **giữ làm chứng cứ nhưng bị che** — chỉ lãnh đạo đơn vị mở được, có ghi nhật ký. Cần xoá hẳn tệp nào (ví dụ ảnh căn cước) thì liên hệ trực ban.
- Hồ sơ **đang xử lý**: ghi nhận yêu cầu, **xoá ngay khi đóng hồ sơ**.
- **Sau khi xoá, cán bộ không còn số để gọi lại** báo kết quả; bà con vẫn tra cứu bằng mã bình thường.

Tin **ẩn danh** thì không có gì để xoá — hệ thống vốn không lưu thông tin cá nhân.`,
      dapEn: `Open **Track** → enter your code → the box **"Quyền đối với thông tin cá nhân của bà con"** (your rights over personal data) → **"Yêu cầu xoá thông tin cá nhân"** (request deletion). Name, phone and email are deleted; the content is kept without identity; attachments are kept as evidence but locked. If the case is still open, deletion happens when it closes. Anonymous reports hold no personal data.`,
      link: [MO_TRA_CUU],
      them: ['bao-mat-thong-tin', 'chinh-sach-bao-mat'],
    },
    {
      id: 'chinh-sach-bao-mat',
      hoi: 'Chính sách bảo mật xem ở đâu?',
      tu: [
        ['chính sách bảo mật', 4], ['chính sách', 3], ['thu thập thông tin gì', 4], ['thu thập những gì', 4], ['điều khoản sử dụng', 4], ['quyền riêng tư', 4],
        ['ip', 2], ['địa chỉ ip', 4], ['privacy policy', 4],
      ],
      mau: ['Chính sách bảo mật', 'Quy định bảo vệ dữ liệu cá nhân', 'Điều khoản sử dụng', 'Privacy policy', 'Chính sách bảo mật ở đâu', 'Đọc quy định bảo vệ dữ liệu', 'Điều khoản bảo mật'],
      dap: `Trang **Chính sách bảo mật** (link ở chân trang) nói rõ:
- **Thu thập**: nội dung ý kiến; họ tên, số điện thoại, email (nếu bà con cung cấp); ảnh đính kèm; địa chỉ IP và loại thiết bị (để chống tin rác). Ý kiến ẩn danh **không** thu họ tên, số điện thoại, email.
- **Bảo vệ**: mã hoá họ tên và số điện thoại, xoá GPS trong ảnh, che danh tính và ghi nhật ký khi cán bộ xem.
- **Mục đích**: chỉ để tiếp nhận, xử lý, phản hồi; không dùng thương mại, không chia sẻ cho bên thứ ba ngoài quy định pháp luật.`,
      link: [{ nhan: 'Mở Chính sách bảo mật', nhanEn: 'Privacy policy', duong: TRANG.baoMat }],
      them: ['bao-mat-thong-tin', 'xoa-thong-tin-ca-nhan'],
    },
    {
      id: 'phan-loai-khong-dung-ai',
      hoi: 'Có AI nào đọc nội dung đơn của tôi không?',
      tu: [
        ['máy ai', 4], ['máy móc đọc', 4], ['robot đọc', 4], ['trí tuệ nhân tạo', 4],
        ['dùng ai', 4], ['có dùng ai', 4], ['phân loại + ai', 4], ['máy tự phân loại', 4], ['use ai', 4],
        ['ai có đọc', 4], ['ai đọc đơn', 4], ['trí tuệ nhân tạo đọc', 4], ['gửi cho google', 4], ['gemini', 4], ['chatgpt', 4], ['openai', 4],
        ['gửi ra nước ngoài', 4], ['dịch vụ bên ngoài', 4], ['máy đọc đơn', 3], ['phân loại bằng gì', 4], ['ai phân loại', 3],
      ],
      mau: ['Có dùng AI đọc đơn không', 'Phân loại bằng máy hay bằng người', 'Đơn có gửi ra nước ngoài không', 'Có AI đọc đơn không', 'Nội dung có gửi cho Google không', 'Phân loại bằng máy hay người', 'Có dùng ChatGPT không'],
      dap: `**Không.** Nội dung bà con gửi được phân loại bằng **bộ từ khoá nghiệp vụ chạy ngay trong hệ thống** của đơn vị — **KHÔNG gửi sang dịch vụ AI bên ngoài** nào. Hệ thống chỉ ra đúng cụm từ nó bắt được, nên cán bộ và bà con đều thấy vì sao nó xếp như vậy.

Chatbox hỗ trợ này cũng **không dùng dịch vụ AI bên ngoài**: câu trả lời soạn sẵn, chạy ngay trên máy bà con, không đọc được hồ sơ đã gửi.`,
      them: ['buoc-phan-tich', 'tro-ly-luu-gi'],
    },

    /* ===================================================================== */
    /* TRA CỨU                                                                 */
    /* ===================================================================== */
    {
      id: 'tra-cuu',
      hoi: 'Tra cứu kết quả ở đâu?',
      hoiEn: 'How do I track my case?',
      tu: [
        ['mã hồ sơ', 4], ['tra hồ sơ', 4], ['tra giúp', 2.5],
        ['check my report', 4], ['where can i check', 4], ['track my report', 4],
        ['check status', 4], ['status of my report', 4], ['xem tình trạng', 4], ['tình trạng đơn', 4],
        ['tra cứu', 4], ['tra cứu kết quả', 4], ['xem kết quả', 4], ['xem tiến độ', 4], ['theo dõi', 3], ['kiểm tra đơn', 4], ['đơn tới đâu', 4],
        ['xử lý tới đâu', 4], ['xem đơn', 3], ['mã tra cứu', 3], ['track', 3], ['tracking', 3], ['check my case', 4], ['case status', 4],
        ['đã xử lý chưa', 4], ['xử lý chưa', 4], ['giải quyết chưa', 4], ['đơn + tới đâu', 4], ['đơn + ra sao', 4], ['biết kết quả', 3],
      ],
      tru: ['quên', 'không nhớ', 'không còn', 'không giữ', 'máy công cộng', 'xoá gì', 'phải xoá', 'điểm thi', 'bảo hiểm', 'mã số thuế', 'vận đơn', 'phạt nguội', 'người bị tố', 'bị tố', 'đối tượng', 'có quyền', 'mượn máy', 'máy người khác', 'máy chung', 'để lại mã', 'lưu lại mã', 'lỡ xoá', 'xoá mất', 'xoá tin nhắn', 'xoá nhầm', 'bị mất', 'không nhớ mã', 'làm lại đơn', 'thông báo', 'theo dõi nhà', 'rình', 'người lạ', 'có người theo dõi', 'bị theo dõi', 'mất mã', 'quên mã', 'lâu', 'chưa xử lý', 'từ chối', 'lost', 'forgot', 'phiếu'],
      mau: ['Tra cứu đơn ở đâu', 'Xem kết quả xử lý', 'Nhập mã tra cứu ở đâu', 'Kiểm tra tiến độ đơn', 'Check my report status', 'Tra cứu ở đâu', 'Xem kết quả đơn', 'Nhập mã để xem tiến độ', 'Đơn của tôi tới đâu rồi', 'Kiểm tra tình trạng đơn', 'Làm sao biết đơn của tôi đã được xử lý chưa', 'Xem tình trạng ý kiến đã gửi ở đâu', 'Đơn tôi gửi hôm qua giờ ra sao'],
      dap: `Có **3 cách**, **không cần đăng nhập**:
1. **Quét mã QR** trên phiếu đã tải về — nhanh nhất.
2. Vào mục **Tra cứu**, nhập **mã tra cứu 6 ký tự**.
3. Máy **tự nhớ các mã** đã gửi từ máy này — vào trang Tra cứu là thấy danh sách, bấm vào xem ngay.

Trang hiện **trạng thái xử lý**, và có khung **"Trao đổi thêm với cán bộ"** (cần mã PIN).`,
      dapEn: `Three ways, no login: (1) scan the **QR code** on your receipt; (2) open **Track** and enter your **6-character code**; (3) codes sent from this device are remembered on the Track page. You'll see the status and the box **"Trao đổi thêm với cán bộ"** (chat with officers — needs your PIN).`,
      link: [MO_TRA_CUU],
      them: ['trang-thai', 'mat-ma-tra-cuu', 'phong-trao-doi'],
    },
    {
      id: 'mat-ma-tra-cuu',
      hoi: 'Quên mã tra cứu phải làm sao?',
      hoiEn: 'I lost my tracking code',
      tu: [
        ['không còn giữ', 4], ['không giữ', 3], ['không còn mã', 4], ['không còn + mã', 4],
        ['lỡ xoá', 3], ['xoá mất', 4], ['xoá + mã', 3], ['xoá tin nhắn', 3], ['mất tin nhắn', 4], ['xoá nhầm', 3],
        ['mã tra cứu bị mất', 4], ['mã tra cứu + mất', 4], ['mã tra cứu + quên', 4], ['mã bị mất', 4], ['bị mất mã', 4], ['làm lại đơn', 3], ['gửi lại từ đầu', 3],
        ['quên lưu mã', 4], ['không lưu mã', 4], ['chưa lưu mã', 4], ['quên ghi mã', 4], ['quên + lưu + mã', 4], ['mất phiếu', 3], ['quên mất mã', 4],
        ['quên mã tra cứu', 4], ['mất mã tra cứu', 4], ['không nhớ mã', 4], ['quên mã', 3], ['mất mã', 3], ['lấy lại mã', 4], ['tìm lại mã', 4],
        ['không biết mã', 3], ['mã tra cứu ở đâu', 4], ['lost my code', 4], ['forgot my code', 4], ['lost tracking code', 4],
        ['lost + code', 4], ['forgot + code', 4],
      ],
      tru: ['pin', 'mã pin', 'xác minh'],
      mau: ['Không lưu lại mã', 'Lỡ xoá mã tra cứu', 'Lấy lại mã tra cứu', 'I lost my tracking code', 'Quên mã tra cứu', 'Mất mã tra cứu phải làm sao', 'Không lưu mã', 'Mất phiếu mã'],
      dap: `Bà con thử:
1. Vào **Tra cứu** trên **chính máy đã gửi** — máy tự nhớ các mã, thấy sẵn danh sách.
2. Mở **thư viện ảnh / Tải xuống**: tìm **phiếu** (ảnh) đã tự tải về lúc gửi — có mã và mã QR.
3. Gửi lúc mất mạng: dùng ô **"Nhận lại tin đã lưu lúc mất mạng"** với **mã nhận kết quả 6 số**.
4. Vẫn không thấy: gửi **có tên** thì gọi trực ban **${trucBan}** trình bày để được hướng dẫn. Gửi **ẩn danh** thì hệ thống không có gì để tra ngược ra bà con — chỉ còn cách tìm lại phiếu hoặc danh sách trên máy.`,
      dapEn: `Try: (1) open **Track** on the **same device** — it remembers your codes; (2) look for the **receipt image** in your photos/downloads; (3) if you sent while offline, use **"Recover a report saved while offline"** with the 6-digit code; (4) otherwise call the duty desk **${trucBan}**.`,
      link: [MO_TRA_CUU],
      them: ['phieu-tra-cuu', 'quet-qr', 'mat-ma-pin'],
    },
    {
      id: 'quet-qr',
      hoi: 'Quét mã QR trên phiếu thế nào?',
      tu: [
        ['quét mã', 4], ['quét qr', 4], ['scan qr', 4],
        ['quét mã qr', 4], ['quét qr', 4], ['mã qr', 3], ['qr code', 3], ['scan qr', 4], ['quét mã', 3], ['camera quét', 4], ['chọn ảnh qr', 4],
        ['qr dán', 3], ['qr ở khu phố', 4], ['qr ở cột điện', 4],
      ],
      tru: ['zalo', 'nhóm'],
      mau: ['Quét mã QR trên phiếu', 'Mã QR dùng để làm gì', 'Quét QR bằng Zalo được không', 'Quét mã QR', 'Mã vuông trên phiếu để làm gì', 'Quét QR bằng điện thoại'],
      dap: `- **Mã QR trên phiếu tra cứu**: mở camera điện thoại hướng vào mã là mở thẳng kết quả. Hoặc vào **Tra cứu** → bấm **biểu tượng QR** → quét bằng camera **hoặc chọn ảnh phiếu** có sẵn trong máy.
- **Mã QR dán ở nơi công cộng** (cổng khu phố, bảng tin tổ dân phố, cột đèn…): quét là mở trang **Gửi ý kiến** và **tự chọn sẵn địa bàn** của đúng điểm đó.`,
      link: [MO_TRA_CUU],
      them: ['tra-cuu', 'phieu-tra-cuu'],
    },
    {
      id: 'trang-thai',
      hoi: 'Các trạng thái xử lý nghĩa là gì?',
      tu: [
        ['nghĩa là sao', 2], ['đang xác minh', 3],
        ['pending', 4], ['pending review', 4], ['what does + mean', 3], ['received', 3], ['processing', 3], ['resolved', 3],
        ['chờ kiểm duyệt', 4], ['đã tiếp nhận', 4], ['không tiếp nhận', 3], ['status', 3],
        ['trạng thái', 3], ['chờ kiểm duyệt', 4], ['đã tiếp nhận', 4], ['đang xử lý', 4], ['đã giải quyết', 4], ['không tiếp nhận', 4],
        ['nghĩa là gì', 2], ['tình trạng hồ sơ', 4], ['status', 3],
      ],
      tru: ['từ chối vì sao', 'tại sao bị từ chối'],
      mau: ['Các trạng thái của đơn', 'Đã tiếp nhận là sao', 'Đang xử lý nghĩa là gì', 'Các trạng thái nghĩa là gì', 'Đang xử lý là sao', 'Chờ kiểm duyệt là gì', 'Đã tiếp nhận nghĩa là gì'],
      dap: `- **Chờ kiểm duyệt** — tin ẩn danh đang được cán bộ sàng lọc trước khi đưa vào xử lý.
- **Đã tiếp nhận** — hệ thống đã ghi nhận ý kiến và cấp mã tra cứu.
- **Đang xử lý** — cán bộ phụ trách đang xác minh, giải quyết.
- **Đã giải quyết** — đã giải quyết và có kết quả trả lời.
- **Từ chối** — không đủ điều kiện thụ lý, **kèm lý do cụ thể**.
- **Không tiếp nhận** — nội dung không đủ căn cứ để thụ lý.`,
      dapEn: `**Pending review** (anonymous report being screened) → **Received** → **Processing** → **Resolved** (with an answer). **Rejected** comes with a reason; **Not accepted** means not enough grounds.`,
      link: [MO_TRA_CUU],
      them: ['bao-lau', 'bi-tu-choi', 'ket-qua-o-dau'],
    },
    {
      id: 'bao-lau',
      hoi: 'Bao lâu thì được giải quyết?',
      hoiEn: 'How long does it take?',
      tu: [
        ['bao lâu', 4], ['mấy ngày', 4], ['bao nhiêu ngày', 4], ['thời hạn giải quyết', 4], ['thời gian xử lý', 4], ['khi nào có kết quả', 4],
        ['bao giờ xong', 4], ['bao giờ có kết quả', 4], ['hạn xử lý', 4], ['how long', 4],
      ],
      tru: ['về quê', 'vắng nhà', 'đi vắng', 'đi du lịch', 'đi xa', 'mã hết hạn', 'mã xác minh', 'nháp', 'bổ sung', 'căn cước', 'hộ chiếu', 'giấy tờ', 'thủ tục', 'cấp đổi', 'cấp lại', 'đăng ký xe',
        'biển số', 'tạm trú', 'thường trú', 'lý lịch'],
      mau: ['Bao lâu thì có kết quả', 'Mấy ngày xử lý xong', 'Thời gian giải quyết', 'How long does it take', 'Bao lâu có kết quả', 'Mấy ngày thì xử lý', 'Khi nào có trả lời', 'Thời gian giải quyết bao lâu'],
      dap: `Thời gian giải quyết **tuỳ tính chất từng vụ việc** và theo quy định của pháp luật — việc cần xác minh nhiều nơi sẽ lâu hơn. Bà con theo dõi ở trang **Tra cứu**: trạng thái đổi khi cán bộ xử lý.
- Cán bộ cần hỏi thêm sẽ nhắn trong **phòng trao đổi** (mã PIN) — bật **thông báo** để khỏi lỡ.
- Lâu chưa thấy chuyển trạng thái: gọi trực ban **${trucBan}**, đọc **mã tra cứu**.

Việc khẩn cấp đừng chờ: gọi **113**.`,
      dapEn: `It depends on the nature of each case and the law. Follow the status on the **Track** page; officers may ask questions in the **PIN chat room**. If nothing changes for a long time, call the duty desk **${trucBan}** with your tracking code.`,
      link: [MO_TRA_CUU],
      them: ['trang-thai', 'thong-bao-tin-moi', 'lau-chua-xu-ly'],
    },
    {
      id: 'bi-tu-choi',
      hoi: 'Vì sao ý kiến bị từ chối?',
      tu: [
        ['vì sao từ chối', 4], ['rejected', 4],
        ['bị từ chối', 4], ['từ chối', 3], ['vì sao bị từ chối', 4], ['tại sao bị từ chối', 4], ['không được tiếp nhận', 4], ['không thụ lý', 4],
        ['lý do từ chối', 4], ['không đồng ý với kết quả', 4], ['kết quả không thoả đáng', 4], ['rejected', 3],
      ],
      mau: ['Sao đơn bị từ chối', 'Bị từ chối thì làm sao', 'Lý do từ chối xem ở đâu', 'Sao bị từ chối', 'Ý kiến bị trả về vì sao', 'Bị từ chối thì làm gì', 'Không tiếp nhận là sao'],
      dap: `Ý kiến bị **Từ chối** luôn có **lý do cụ thể** hiện ở trang Tra cứu (ví dụ không thuộc thẩm quyền, thiếu căn cứ). **Không tiếp nhận** nghĩa là nội dung không đủ căn cứ để thụ lý.

Bà con có thêm thông tin, chứng cứ thì **gửi ý kiến mới**, ghi rõ *"bổ sung cho mã XXXXXX"*. Không đồng ý với kết quả giải quyết: gửi ở nhóm **Khiếu nại, tố cáo**, ghi rõ mã cũ. Hoặc gọi trực ban **${trucBan}**.`,
      link: [MO_TRA_CUU],
      them: ['khieu-nai-can-bo', 'ngoai-dia-ban'],
    },
    {
      id: 'lau-chua-xu-ly',
      hoi: 'Gửi lâu rồi mà chưa thấy ai trả lời?',
      tu: [
        ['động tĩnh', 4], ['tuần rồi + chưa', 4], ['tháng rồi + chưa', 4],
        ['chưa thấy ai xử lý', 4], ['chưa thấy ai', 3], ['mấy tuần', 3], ['mấy tháng', 3],
        ['lâu vậy', 3], ['sao lâu', 3], ['lâu thế', 3], ['chậm quá', 3], ['chưa có kết quả', 4], ['no response', 4], ['still waiting', 4],
        ['chưa thấy trả lời', 4], ['chưa ai trả lời', 4], ['chưa ai xử lý', 4], ['không ai xử lý', 4], ['lâu quá', 3], ['quá hạn', 3],
        ['mãi không thấy', 4], ['chưa thấy xử lý', 4], ['vẫn chờ', 3], ['chờ mãi', 4], ['không thấy phản hồi', 4], ['im lặng', 2],
      ],
      mau: ['Gửi lâu rồi chưa ai xử lý', 'Đơn nằm im cả tháng', 'Chờ mãi không thấy phản hồi', 'Sao xử lý chậm vậy', 'Gửi lâu rồi chưa ai trả lời', 'Chưa ai liên lạc', 'Đơn nằm im lâu quá', 'Sao chưa xử lý'],
      tru: ['mã xác minh', 'tin nhắn mã', 'mã otp', 'nhận mã', 'thấy mã', 'chờ mã', 'mã chưa', 'mã không'],
      dap: `Bà con xem lần lượt:
1. Vào **Tra cứu** bằng mã: hồ sơ ở bước nào? Tin **ẩn danh** phải qua **"Chờ kiểm duyệt"** trước.
2. Vào **phòng trao đổi** (mã PIN) — có thể cán bộ đã nhắn hỏi thêm mà bà con chưa trả lời.
3. Tra cứu **không ra mã**, hoặc lâu chưa chuyển trạng thái: gọi trực ban **${trucBan}**, đọc mã tra cứu để cán bộ kiểm tra.`,
      link: [MO_TRA_CUU, GOI_TRUC_BAN],
      them: ['bao-lau', 'phong-trao-doi', 'thong-bao-tin-moi'],
    },
    {
      id: 'ket-qua-o-dau',
      hoi: 'Cán bộ có gọi lại báo kết quả không?',
      tu: [
        ['gọi điện báo lại', 4], ['gọi + báo lại', 4], ['báo lại', 2],
        ['có ai gọi lại', 4], ['gọi lại cho tôi không', 4],
        ['trả lời tôi', 3], ['trả lời bằng cách nào', 4], ['bằng cách nào', 1.5], ['phản hồi bằng cách nào', 4], ['trả lời qua đâu', 4], ['nhận phản hồi', 4], ['thông báo kết quả', 4], ['gửi kết quả', 3], ['kết quả gửi về', 4],
        ['gọi lại báo', 4], ['có gọi lại không', 4], ['báo kết quả', 3], ['nhận kết quả ở đâu', 4], ['kết quả trả lời', 4], ['trả lời ở đâu', 4],
        ['liên hệ lại', 3], ['phản hồi kết quả', 4],
      ],
      tru: ['nhờ', 'nhắn giúp', 'chuyển lời', 'bảo cán bộ', 'hỏi thêm', 'pin'],
      mau: ['Kết quả xem ở đâu', 'Làm sao biết kết quả', 'Có nhắn kết quả qua điện thoại không', 'Cán bộ có gọi lại không', 'Kết quả có gửi về điện thoại không', 'Nhận kết quả bằng cách nào'],
      dap: `Kết quả được cập nhật ở trang **Tra cứu** (trạng thái **Đã giải quyết** kèm trả lời). Gửi **có tên** thì cán bộ có thể dùng số điện thoại bà con cung cấp để phản hồi trực tiếp. Gửi **ẩn danh** thì theo dõi bằng mã tra cứu và **phòng trao đổi** (mã PIN).`,
      link: [MO_TRA_CUU],
      them: ['tra-cuu', 'thong-bao-tin-moi'],
    },
    {
      id: 'xoa-danh-sach-ma',
      hoi: 'Dùng máy chung thì xoá mã đã lưu thế nào?',
      tu: [
        ['máy công cộng', 4], ['máy tính công cộng', 4], ['tra cứu xong + xoá', 4], ['xoá gì', 3],
        ['mượn máy', 4], ['để lại mã', 4], ['lưu lại mã', 3],
        ['máy chung', 4], ['xoá mã đã lưu', 4], ['xoá lịch sử tra cứu', 4],
        ['máy chung', 4], ['máy người khác', 4], ['máy tiệm', 4], ['tiệm net', 4], ['xoá hết', 3], ['xoá mã đã lưu', 4], ['xoá lịch sử', 4],
        ['xóa lịch sử', 4], ['danh sách mã', 3], ['mượn điện thoại', 4],
      ],
      mau: ['Xoá mã đã lưu trên máy', 'Dùng máy chung có lộ mã không', 'Tra cứu trên máy người khác', 'Xoá lịch sử tra cứu'],
      tru: ['dữ liệu', 'thông tin cá nhân'],
      dap: `Danh sách mã đã gửi chỉ lưu trên máy của bà con, không ai khác xem được qua mạng. Nhưng **dùng máy chung** (máy cơ quan, tiệm net, điện thoại mượn) thì nên dọn:
- Trang **Tra cứu**: bấm **X** từng mã, hoặc **"Xoá hết"**.
- Khung chatbox: bấm biểu tượng **thùng rác** để xoá cuộc trò chuyện.
- Có tin chờ gửi lúc mất mạng mà không gửi nữa: bấm **"Xoá tin chờ"**.
- Thông báo khi đóng trang đã bật thì bấm **Tắt** trong phòng trao đổi.`,
      link: [MO_TRA_CUU],
      them: ['an-danh-an-toan', 'tra-cuu'],
    },

    /* ===================================================================== */
    /* PHÒNG TRAO ĐỔI, MÃ PIN, BỔ SUNG, THÔNG BÁO                               */
    /* ===================================================================== */
    {
      id: 'phong-trao-doi',
      hoi: 'Trao đổi với cán bộ về việc đã gửi thế nào?',
      hoiEn: 'How do I chat with an officer about my case?',
      tu: [
        ['trao đổi trực tiếp', 4], ['cán bộ thụ lý', 4], ['trao đổi với cán bộ', 4], ['nói chuyện với cán bộ', 4], ['liên lạc với cán bộ', 3],
        ['hỏi lại cán bộ', 4], ['hỏi lại + cán bộ', 4], ['chưa hiểu + cán bộ', 3], ['cán bộ trả lời + hỏi', 3],
        ['nhắn hỏi thêm', 4], ['trả lời cán bộ', 4], ['xem tin cán bộ', 4],
        ['phòng trao đổi', 4], ['trao đổi với cán bộ', 4], ['trao đổi thêm', 4], ['nhắn tin với cán bộ', 4], ['nhắn cho cán bộ', 4], ['chat với cán bộ', 4],
        ['hỏi cán bộ', 3], ['cán bộ hỏi thêm', 4], ['hỏi thêm + trả lời', 4], ['vào phòng', 3], ['liên lạc với cán bộ', 4], ['chat with officer', 4], ['message the officer', 4],
        ['nhắn tin cho cán bộ', 4], ['nhắn tin + cán bộ', 4], ['chat + officer', 4], ['talk + officer', 4], ['message + officer', 4],
      ],
      tru: ['bị khoá', 'khoá rồi', 'đã khoá', 'không nhắn được', 'mất pin', 'quên pin', 'đóng'],
      mau: ['Phòng trao đổi là gì', 'Nhắn tin với cán bộ ở đâu', 'Hỏi thêm cán bộ thụ lý', 'Chat với cán bộ phụ trách đơn', 'Vào phòng trao đổi thế nào', 'Nhắn tin với cán bộ', 'Chat với cán bộ phụ trách'],
      dap: `Vào **Tra cứu** → nhập **mã tra cứu** → khung **"Trao đổi thêm với cán bộ"** → nhập **mã PIN 6 số** → **Vào phòng**.
- Cán bộ hỏi thêm chi tiết (áo màu gì, mấy giờ, biển số…), bà con trả lời ngay trong phòng.
- Kênh **không lộ danh tính**: hệ thống chỉ lưu nội dung tin nhắn — **gửi ẩn danh vẫn dùng được**.
- Trong phòng có nút **"Bổ sung thông tin"** (72 giờ đầu) và bật **thông báo** khi cán bộ nhắn.
- Hồ sơ giải quyết xong hoặc bị từ chối thì **kênh đóng**: không nhắn thêm được, vẫn đọc lại được.`,
      dapEn: `Open **Track** → enter your code → the box **"Trao đổi thêm với cán bộ"** (chat with officers) → enter your **6-digit PIN** → **"Vào phòng"** (enter). Officers can ask follow-up questions and you reply there; only message text is stored, so it works for anonymous reports too. The room closes (read-only) when the case is resolved or rejected.`,
      link: [MO_TRA_CUU],
      them: ['ma-pin', 'bo-sung-thong-tin', 'thong-bao-tin-moi'],
    },
    {
      id: 'ma-pin',
      hoi: 'Mã PIN là gì, khác mã tra cứu thế nào?',
      hoiEn: 'What is the PIN?',
      tu: [
        ['nhập mã pin', 4], ['pin ở đâu', 4],
        ['mã pin', 4], ['pin là gì', 4], ['pin', 3], ['pin dùng để làm gì', 4], ['khác mã tra cứu', 4], ['hai mã khác nhau', 4],
        ['pin mấy số', 4], ['nhập pin', 3], ['pin sai', 4], ['what is the pin', 4],
      ],
      tru: ['hết pin', 'sạc pin', 'pin điện thoại', 'pin yếu', 'pin máy', 'cục pin', 'sập nguồn', 'mất', 'quên', 'không nhớ', 'lấy lại'],
      mau: ['Mã PIN để làm gì', 'PIN khác mã tra cứu thế nào', 'Nhập PIN ở đâu', 'Mã PIN là gì', 'Mã PIN dùng để làm gì', 'Mã PIN khác mã tra cứu thế nào', 'Nhập mã PIN ở đâu'],
      dap: `Gửi xong, bà con có **hai mã khác nhau**:
- **Mã tra cứu** (6 ký tự, chữ và số) — để **xem tiến độ**. Lộ ra thì người khác cũng chỉ biết đơn đang ở bước nào.
- **Mã PIN** (6 chữ số) — để vào **phòng trao đổi** với cán bộ và **bổ sung thông tin**.

Vì sao cần PIN riêng: trong phòng có câu hỏi nghiệp vụ của cán bộ — lộ ra là lộ hướng xác minh, kẻ bị tố giác có thể mạo danh người báo tin. **PIN chỉ hiện một lần lúc gửi xong**, không in trên phiếu, hệ thống chỉ giữ bản mã hoá nên **không cấp lại được**. **Không đưa PIN cho ai**, kể cả người xưng là công an.`,
      dapEn: `You get **two codes**: the **tracking code** (6 characters) to see progress, and the **PIN** (6 digits) to enter the chat room with officers and add information. The PIN is **shown only once**, is not on the receipt and **cannot be re-issued**. Never give your PIN to anyone.`,
      them: ['mat-ma-pin', 'phong-trao-doi'],
    },
    {
      id: 'mat-ma-pin',
      hoi: 'Mất mã PIN phải làm sao?',
      hoiEn: 'I lost my PIN',
      tu: [
        ['lấy lại mã pin', 4], ['lấy lại pin', 4],
        ['mất mã pin', 4], ['quên mã pin', 4], ['mất pin', 4], ['quên pin', 4], ['không nhớ pin', 4], ['lấy lại pin', 4], ['cấp lại pin', 4],
        ['cấp lại mã pin', 4], ['pin bị mất', 4], ['lost my pin', 4], ['forgot my pin', 4], ['forgot pin', 4],
      ],
      mau: ['Mất PIN làm sao', 'Cấp lại mã PIN được không', 'Lấy lại mã PIN', 'Quên mã PIN', 'Mất mã PIN', 'Không nhớ PIN', 'Cấp lại mã PIN'],
      tru: ['hết pin', 'sạc pin', 'pin điện thoại', 'pin yếu', 'pin máy', 'cục pin', 'sập nguồn'],
      dap: `Mã PIN **không cấp lại được** — hệ thống chỉ lưu bản mã hoá, không ai đọc ngược ra được, kể cả cán bộ.
- Bà con **vẫn tra cứu tiến độ bình thường** bằng mã tra cứu, chỉ là không vào được phòng trao đổi.
- Cần bổ sung thông tin: gọi trực ban **${trucBan}**, hoặc **gửi ý kiến mới** ghi rõ *"bổ sung cho mã XXXXXX"*, viết thật đầy đủ kèm ảnh.`,
      dapEn: `The PIN **cannot be re-issued** — only an encrypted form is stored. You can still follow progress with your tracking code. To add information, call the duty desk **${trucBan}** or send a new report mentioning your old code.`,
      link: [GOI_TRUC_BAN],
      them: ['ma-pin', 'tra-cuu'],
    },
    {
      id: 'bo-sung-thong-tin',
      hoi: 'Bổ sung thông tin, ảnh cho ý kiến đã gửi?',
      tu: [
        ['bổ sung chứng cứ', 4], ['thêm chứng cứ', 4], ['bổ sung + sau khi gửi', 4],
        ['bổ sung thông tin', 4], ['bổ sung', 1.2], ['bổ sung + đã gửi', 4], ['bổ sung + ý kiến', 4], ['bổ sung + đơn', 4], ['gửi thêm ảnh', 4], ['thêm ảnh', 3], ['thêm thông tin', 4], ['gửi bổ sung', 4], ['72 giờ', 4],
        ['quên ghi', 3], ['ghi thiếu', 4], ['muốn nói thêm', 4], ['thêm chứng cứ', 4], ['add information', 4],
      ],
      tru: ['báo cho anh', 'báo cho cán bộ', 'nhắn với', 'nói với', 'đính kèm ảnh khi gửi'],
      mau: ['Bổ sung thông tin cho đơn', 'Gửi thêm ảnh sau khi gửi', 'Thêm chứng cứ cho đơn cũ', 'Quên ghi chi tiết muốn bổ sung', 'Bổ sung thông tin cho đơn đã gửi', 'Gửi thêm ảnh', 'Muốn thêm chứng cứ', 'Quên ghi một chi tiết'],
      dap: `Vào **Tra cứu** → nhập mã → **phòng trao đổi** (mã PIN) → bấm **"Bổ sung thông tin, ảnh cho hồ sơ"**.
- Bổ sung được **trong 72 giờ kể từ lúc gửi**, **tối đa 5 lần**; mỗi lần kèm **tối đa 3 ảnh** (ảnh cũng tự xoá vị trí GPS).
- Phần bổ sung **lưu riêng**, không sửa nội dung đã gửi.

Quá 72 giờ: nhắn cho cán bộ ngay trong phòng trao đổi, hoặc gọi trực ban **${trucBan}**. Mất PIN: gửi ý kiến mới ghi *"bổ sung cho mã XXXXXX"*.`,
      link: [MO_TRA_CUU],
      them: ['phong-trao-doi', 'mat-ma-pin'],
    },
    {
      id: 'thong-bao-tin-moi',
      hoi: 'Làm sao biết khi cán bộ nhắn lại?',
      tu: [
        ['thông báo đỏ', 4], ['dấu đỏ', 3], ['chấm đỏ + tra cứu', 4], ['khi nào cán bộ trả lời', 4], ['cán bộ trả lời khi nào', 4], ['biết khi nào', 3],
        ['báo khi có tin', 4], ['nhận thông báo', 4], ['cán bộ nhắn lại', 4], ['notification', 4],
        ['thông báo', 3], ['bật thông báo', 4], ['báo khi cán bộ', 4], ['cán bộ nhắn', 3], ['tin nhắn mới', 4], ['nhận thông báo', 4],
        ['khi đóng trang', 4], ['tắt thông báo', 4], ['bị chặn thông báo', 4], ['notification', 4],
      ],
      tru: ['tạm dừng', 'chính sách'],
      mau: ['Có thông báo khi cán bộ trả lời không', 'Bật thông báo tin mới', 'Làm sao biết có tin nhắn mới', 'Có thông báo khi cán bộ nhắn không', 'Bật thông báo', 'Làm sao biết cán bộ trả lời', 'Nhận thông báo trên điện thoại'],
      dap: `Trong **phòng trao đổi** có khung bật thông báo, bà con tự chọn:
1. **Báo khi trang còn mở** — bấm **"Bật thông báo"** rồi cho phép. Thông báo chỉ ghi **"Tin nhắn mới"**, không có nội dung.
2. **Báo cả khi đã đóng trang** — đọc kỹ rồi bấm bật. Máy chủ phải lưu địa chỉ nhận thông báo của trình duyệt (được mã hoá, **tự xoá khi hồ sơ khép lại** hoặc sau một số ngày); thông báo đi qua máy chủ của hãng trình duyệt. Mỗi trình duyệt chỉ báo cho **một ý kiến** một lúc. Tắt lúc nào cũng được.

**iPhone/iPad**: phải **Thêm vào Màn hình chính** và mở trang từ biểu tượng đó mới báo được khi đã đóng trang. Trang bị chặn thông báo: bấm **ổ khoá** cạnh địa chỉ trang → Thông báo → Cho phép → tải lại trang.`,
      link: [MO_TRA_CUU],
      them: ['phong-trao-doi', 'cai-ung-dung'],
    },
    {
      id: 'phong-da-dong',
      hoi: 'Sao phòng trao đổi không nhắn được nữa?',
      tu: [
        ['trong phòng', 1.5], ['gửi tin trong phòng', 4], ['nhắn trong phòng', 4], ['phòng + không gửi được', 4], ['phòng + không nhắn được', 4], ['không gửi được tin', 3],
        ['phòng chat', 4], ['phòng + khoá', 4], ['phòng + khóa', 4], ['chat + khoá', 4], ['không vào được phòng', 4], ['phòng + đóng', 4], ['không chat được', 4],
        ['kênh trao đổi đã đóng', 4], ['phòng đã đóng', 4], ['không nhắn được', 4], ['không gửi được tin nhắn', 4], ['đóng kênh', 4],
        ['không trả lời được cán bộ', 4],
        ['đã đóng', 3], ['bị đóng', 3], ['phòng trao đổi đã đóng', 4],
      ],
      mau: ['Không nhắn được cho cán bộ nữa', 'Sao phòng chat bị khoá', 'Muốn hỏi thêm khi phòng đã đóng', 'Phòng trao đổi đã đóng', 'Không nhắn được nữa', 'Phòng chat bị khoá', 'Sao không gửi tin cho cán bộ được'],
      dap: `Hồ sơ **đã giải quyết xong** hoặc **không tiếp nhận / từ chối** thì kênh trao đổi **đóng lại**: không nhắn thêm được, nhưng **vẫn đọc lại được** toàn bộ nội dung cũ.

Còn thông tin mới: **gửi ý kiến mới**, ghi rõ *"liên quan mã XXXXXX"*, hoặc gọi trực ban **${trucBan}**.`,
      link: [MO_GUI],
      them: ['bi-tu-choi', 'gui-y-kien'],
    },

    /* ===================================================================== */
    /* LỪA ĐẢO                                                                  */
    /* ===================================================================== */
    {
      id: 'canh-giac-lua-dao',
      hoi: 'Cảnh giác lừa đảo qua điện thoại',
      hoiEn: 'Common scams to watch out for',
      tu: [
        ['nợ cước', 4], ['cước điện', 3], ['nợ tiền điện', 4], ['tin nhắn + cắt điện', 4], ['gọi + cắt điện', 4], ['khoá sim', 4], ['cắt sim', 4],
        ['lừa đảo', 3], ['cảnh giác', 3], ['thủ đoạn', 3], ['chiêu lừa', 4], ['lừa qua mạng', 4], ['lừa qua điện thoại', 4], ['việc nhẹ lương cao', 4],
        ['đầu tư sinh lời', 4], ['sàn ảo', 4], ['tiền ảo', 3], ['link lạ', 4], ['đường link lạ', 4], ['tin nhắn lạ', 3], ['cuộc gọi lạ', 4],
        ['bắt cóc online', 4], ['bắt cóc trực tuyến', 4], ['trúng thưởng', 4], ['nhận quà', 3], ['sim 4g', 3], ['khoá sim', 3],
        ['mạo danh', 3], ['giả danh', 3], ['nhận diện lừa đảo', 4], ['scam', 3], ['fraud', 3],
        ['ghép mặt', 4], ['giả giọng', 4], ['deepfake', 4], ['mượn tiền', 3], ['nhắn tin mượn tiền', 4], ['làm nhiệm vụ', 4], ['chốt đơn', 4],
        ['telegram', 2], ['việc nhẹ', 3], ['campuchia', 2], ['bắt cóc + du học', 4], ['bắt cóc + cuộc gọi', 4], ['tiền chuộc', 2],
      ],
      tru: ['trang này', 'trang web này', 'bị lừa', 'đã chuyển', 'mất tiền', 'vneid', 'xưng công an', 'giả công an', 'lỡ chuyển', 'giữ không cho về', 'không cho về',
        'không rút được', 'nạp tiền'],
      mau: ['Cách nhận biết lừa đảo', 'Việc nhẹ lương cao có phải lừa đảo', 'Cảnh báo lừa đảo mới', 'Cuộc gọi lạ yêu cầu chuyển tiền', 'Nhận biết lừa đảo qua mạng', 'Tin nhắn trúng thưởng có thật không', 'Lừa đảo việc nhẹ lương cao', 'Cuộc gọi lạ đòi chuyển tiền', 'Các chiêu lừa đảo hay gặp hiện nay', 'Làm sao nhận biết cuộc gọi lừa đảo', 'Có tin nhắn bảo tôi trúng thưởng'],
      dap: () => kem(`**Công an KHÔNG BAO GIỜ gọi điện hay nhắn tin** hỏi mật khẩu, mã OTP, số tài khoản, hay bắt chuyển tiền để "chứng minh trong sạch". Ai làm vậy là kẻ lừa đảo — **tắt máy và báo công an**.

Thủ đoạn hay gặp:
- Giả **công an, viện kiểm sát, toà án** báo "liên quan vụ án", đòi chuyển tiền
- **Việc nhẹ lương cao**, cộng tác viên chốt đơn, làm nhiệm vụ nhận hoa hồng
- **Đầu tư sinh lời nhanh**, sàn ảo, tiền ảo
- **Giả người thân** nhắn mượn tiền gấp, có khi **gọi video bằng hình ghép mặt, giả giọng** → gọi lại số quen để hỏi
- **"Bắt cóc online"**: báo con em (thường đang đi học xa, du học) bị bắt giữ, đòi chuyển tiền chuộc → **gọi ngay cho người thân, nhà trường**, không chuyển tiền, báo **113**
- **Đường link, mã QR lạ** dẫn tới trang giả đăng nhập ngân hàng, cài ứng dụng lạ
- Hứa **"lấy lại tiền bị lừa"** có thu phí

Mục **Tin tức** → **Cảnh giác** cập nhật thủ đoạn mới.`, phanTinTuc(true)),
      dapEn: `Police **never** call or text asking for passwords, OTP codes or bank details, or ask you to transfer money "to prove your innocence". Common scams: fake police/court calls, "easy job, high pay", quick-profit investments, fake relatives asking for money (sometimes on a video call with a faked face or voice), "online kidnapping" calls demanding ransom for a child studying away (call the child or the school directly, never pay, call 113), strange links/QR codes, and "we can recover your lost money" offers. Hang up and report it.`,
      link: [{ nhan: 'Xem tin Cảnh giác', nhanEn: 'News', duong: TRANG.tinTuc }],
      them: ['bi-lua-dao', 'gia-danh-cong-an', 'lua-dao-vneid'],
    },
    {
      id: 'bi-lua-dao',
      hoi: 'Tôi bị lừa chuyển tiền rồi, phải làm gì?',
      hoiEn: 'I was scammed — what should I do?',
      tu: [
        ['chặn liên lạc', 4], ['bị chặn liên lạc', 4], ['chuyển khoản + bị chặn', 4], ['mua hàng online', 3], ['mua hàng qua mạng', 3], ['không giao hàng', 3], ['không nhận được hàng', 4],
        ['cho người lạ', 3], ['lỡ cho', 3], ['lỡ đưa', 3], ['lộ mã otp', 4], ['đưa mã otp', 4], ['cho mã otp', 4], ['đọc mã otp', 4], ['cung cấp mã otp', 4], ['otp ngân hàng', 4], ['mã otp + người lạ', 5],
        ['bị lừa', 4], ['bị lừa đảo', 4], ['bị lừa tiền', 4], ['đã chuyển tiền', 4], ['chuyển nhầm', 3], ['mất tiền', 3], ['bị chiếm đoạt', 4],
        ['bị lừa mất', 4], ['lấy lại tiền', 4], ['đòi lại tiền', 4], ['bị hack', 3], ['mất tài khoản', 3], ['bị trừ tiền', 4], ['i was scammed', 4], ['got scammed', 4],
        ['chuyển tiền cho', 3], ['chuyển tiền rồi', 4], ['chuyển tiền xong', 4], ['dụ chuyển tiền', 4], ['lỡ chuyển', 4], ['không rút được', 4], ['không rút được tiền', 4], ['nạp tiền', 3],
      ],
      mau: ['Tôi bị lừa mất tiền', 'Bị lừa đảo qua mạng phải làm sao', 'Mua hàng online bị lừa', 'I was scammed', 'Lỡ đưa mã OTP cho người lạ', 'Bị lừa mất tiền phải làm sao', 'Chuyển nhầm tiền cho kẻ gian', 'Bị chiếm tài khoản', 'Tôi bị lừa mất 50 triệu qua mạng', 'Lỡ chuyển tiền cho kẻ lừa đảo rồi', 'Bị chiếm đoạt tài khoản ngân hàng thì báo ai'],
      dap: `Bà con làm ngay:
1. **Ngừng chuyển thêm tiền**, ngừng liên lạc với kẻ lừa; không bấm thêm link, không cài thêm ứng dụng.
2. **Gọi ngay tổng đài ngân hàng** của bà con để báo và đề nghị hỗ trợ xử lý giao dịch; đổi mật khẩu ngân hàng, email, mạng xã hội.
3. **Giữ lại chứng cứ**: tin nhắn, số điện thoại, tài khoản nhận tiền, biên lai/sao kê chuyển tiền, ảnh chụp màn hình.
4. **Báo công an**: gửi qua **Gửi ý kiến** nhóm **Tố giác tin báo** (kèm ảnh chụp), hoặc đến trụ sở ${ten}, gọi trực ban **${trucBan}**.

⚠️ Cẩn thận lần lừa thứ hai: ai hứa **"lấy lại tiền bị lừa"** mà đòi phí đều là lừa đảo.`,
      dapEn: `1) Stop sending money and stop contacting the scammer. 2) **Call your bank's hotline immediately** and change your passwords. 3) **Keep evidence**: messages, phone numbers, receiving account, transfer receipts, screenshots. 4) **Report it** via **Submit report** → category **"Tố giác tin báo"** (crime report), attaching screenshots, or contact the ward police (${trucBan}). Beware of "money recovery" offers — they are scams too.`,
      link: [MO_GUI, GOI_TRUC_BAN],
      them: ['canh-giac-lua-dao', 'gui-an-danh'],
    },
    {
      id: 'gia-danh-cong-an',
      hoi: 'Có người xưng công an gọi bắt chuyển tiền?',
      tu: [
        ['tự xưng', 4], ['xưng là', 3], ['cán bộ thuế', 4], ['yêu cầu cài', 4], ['bắt cài', 4],
        ['viện kiểm sát', 4], ['toà án', 3], ['tòa án', 3], ['xưng là cán bộ', 4], ['tự xưng', 3],
        ['xưng là công an', 4], ['tự xưng công an', 4], ['giả công an', 4], ['tài khoản tạm giữ', 4], ['chuyển tiền để xác minh', 4], ['fake police', 4],
        ['xưng công an', 4], ['tự xưng công an', 4], ['giả công an', 4], ['giả danh công an', 4], ['mạo danh công an', 4], ['công an gọi điện', 4],
        ['công an gọi cho tôi', 4], ['công an nhắn tin', 4], ['giấy triệu tập qua zalo', 4], ['triệu tập qua điện thoại', 4], ['liên quan vụ án', 4],
        ['chứng minh trong sạch', 4], ['tài khoản tạm giữ', 4], ['viện kiểm sát gọi', 4], ['toà án gọi', 4], ['tòa án gọi', 4],
      ],
      mau: ['Người tự xưng viện kiểm sát yêu cầu chuyển tiền', 'Công an có gọi điện bắt chuyển tiền không', 'Bị dọa liên quan đến vụ án qua điện thoại', 'Có người xưng công an gọi điện', 'Người tự xưng viện kiểm sát đòi tiền', 'Bị dọa liên quan vụ án', 'Có người tự nhận là công an gọi bảo tôi liên quan đường dây rửa tiền', 'Công an có làm việc qua điện thoại không'],
      dap: `**Đó là dấu hiệu lừa đảo.** Cơ quan công an **không làm việc, không lấy lời khai qua điện thoại hay Zalo**, **không bao giờ** yêu cầu chuyển tiền vào "tài khoản tạm giữ", không hỏi mã OTP, mật khẩu, không bắt cài ứng dụng.

- **Tắt máy**, không làm theo, không chuyển tiền, không cung cấp mã.
- Muốn biết có thật mình được mời làm việc không: **tự gọi** trực ban **${trucBan}** (đừng gọi lại số vừa gọi đến).
- Báo lại số điện thoại đó qua **Gửi ý kiến** để cán bộ nắm.`,
      link: [GOI_TRUC_BAN],
      them: ['canh-giac-lua-dao', 'bi-lua-dao'],
    },
    {
      id: 'lua-dao-vneid',
      hoi: 'Có người hướng dẫn cài lại VNeID qua đường link?',
      tu: [
        ['gọi điện + vneid', 4], ['yêu cầu cài vneid', 4], ['công an có gọi + cài', 4], ['công an có gọi + hướng dẫn', 4],
        ['cài lại vneid', 4], ['vneid giả', 4], ['nhận tiền hỗ trợ', 4], ['cập nhật vneid', 4],
        ['cài lại vneid', 4], ['vneid giả', 4], ['link vneid', 4], ['cập nhật định danh', 4], ['kích hoạt định danh qua link', 4], ['cài ứng dụng lạ', 4],
        ['ứng dụng lạ', 3], ['cài app lạ', 4], ['tích hợp thông tin qua điện thoại', 4], ['cập nhật thông tin cư trú qua điện thoại', 4],
      ],
      mau: ['Có người gọi hướng dẫn cài lại VNeID', 'Link cập nhật VNeID lạ', 'Có người bảo nâng cấp định danh mức 2 qua điện thoại', 'Có người gọi bảo cài lại VNeID', 'Nhận link cập nhật định danh', 'Hướng dẫn nâng cấp VNeID qua điện thoại'],
      dap: `**Cảnh giác — đây là thủ đoạn lừa đảo phổ biến.** Kẻ gian giả cán bộ, hướng dẫn "cập nhật định danh điện tử", "tích hợp căn cước" bằng cách **bấm link, cài ứng dụng** — thực chất là phần mềm chiếm quyền điện thoại để rút tiền.

- Ứng dụng **VNeID** chỉ tải từ **App Store** hoặc **Google Play**; cơ quan công an **không gửi link cài ứng dụng** qua tin nhắn, Zalo.
- Không cấp quyền **trợ năng**, quyền điều khiển máy cho ứng dụng lạ.
- Lỡ cài: **tắt mạng** điện thoại, **gọi ngay ngân hàng**, rồi báo công an.`,
      them: ['canh-giac-lua-dao', 'vneid'],
    },

    /* ===================================================================== */
    /* BẢN ĐỒ, ĐIỂM ĐEN, DỰ BÁO MƯA, TIN TỨC                                   */
    /* ===================================================================== */
    {
      id: 'ban-do-an-ninh',
      hoi: 'Trang Bản đồ an ninh xem được gì?',
      tu: [
        ['tình hình', 3], ['xem tình hình', 4], ['quanh nhà', 3], ['quanh khu', 3], ['khu vực mình', 3],
        ['bản đồ', 3], ['bản đồ an ninh', 4], ['tình hình an ninh', 4], ['khu nào nhiều', 4], ['khu nào nguy hiểm', 4], ['chấm đỏ', 4], ['chấm xám', 4],
        ['cảnh báo tại địa bàn', 4], ['7 ngày qua', 3], ['30 ngày', 3], ['3 tháng', 3], ['map', 2],
        ['nhiều vụ việc', 4], ['an ninh trật tự', 3], ['antt', 3], ['tình hình an ninh trật tự', 4], ['an ninh khu phố', 4],
        /* Hỏi số tin của một khu phố — "bao nhiêu tin" một mình là hỏi giới hạn gửi */
        ['khu phố + bao nhiêu tin', 5], ['khu phố + bao nhiêu vụ', 5],
        ...(DV.khuPho ?? []).flatMap((x) => [[`${x} + bao nhiêu tin`, 5], [`${x} + bao nhiêu vụ`, 5]]),
      ],
      tru: ['đánh dấu chỗ', 'đánh dấu vị trí', 'đánh dấu nơi', 'chỗ xảy ra', 'nơi xảy ra', 'ghim vị trí', 'chọn vị trí', 'vị trí vụ việc', 'gửi vị trí', 'điểm đen',
        /* Số vụ tai nạn nằm ở trang Điểm đen, bản đồ chỉ có tổng số tin */
        'tai nạn'],
      mau: ['Khu nào nhiều vụ việc', 'Xem tình hình an ninh khu phố', 'Bản đồ an ninh xem gì', 'Chấm trên bản đồ là gì', 'Xem khu nào nhiều vụ việc', 'Bản đồ tội phạm'],
      dap: (ngu) => phanBanDo(ngu, `Trang **Bản đồ** cho bà con xem **số lượng tin đã tiếp nhận theo từng địa bàn** trong **7 ngày, 30 ngày hoặc 3 tháng qua** — để biết khu mình đang có vấn đề gì mà phòng ngừa.
- **Chấm càng lớn, càng đỏ**: địa bàn đó nhiều tin báo hơn. **Chấm xám**: chưa đủ dữ liệu để công bố — không phải nơi đó không có việc gì.
- Khung **"Cảnh báo tại địa bàn"** liệt kê những nơi nhiều tin báo nhất.
- **Không hiện nội dung tin, không hiện ai đã báo.**`),
      link: [{ nhan: 'Mở Bản đồ', duong: TRANG.banDo }],
      them: ['diem-den', 'ai-xem-duoc'],
    },
    {
      id: 'diem-den',
      hoi: 'Điểm đen giao thông là gì, xem ở đâu?',
      tu: [
        ['hay tai nạn', 4], ['hay xảy ra tai nạn', 4], ['nhiều tai nạn', 4], ['hay bị tai nạn', 4],
        ['điểm đen', 4], ['điểm đen giao thông', 4], ['hay xảy ra tai nạn', 4], ['thường xảy ra tai nạn', 4], ['đoạn đường nguy hiểm', 4],
        ['khu hay tai nạn', 4], ['ngã tư nguy hiểm', 4], ['black spot', 4], ['hay tai nạn nhất', 4], ['tai nạn nhất', 4],
        ['bao nhiêu vụ tai nạn', 4], ['số vụ tai nạn', 4],
      ],
      mau: ['Điểm đen giao thông', 'Đoạn đường hay xảy ra tai nạn', 'Điểm đen là gì', 'Đoạn đường nào nguy hiểm', 'Chỗ hay tai nạn', 'Xem điểm đen ở đâu'],
      dap: () => phanDiemDen() ?? `Trang **Điểm đen** liệt kê **những khu thường xảy ra tai nạn** trên địa bàn, mỗi khu có số **vụ tai nạn, người tử vong, người bị thương** theo kỳ thống kê ghi ở mỗi khu, và nút **"Xem trên bản đồ"**. Đi qua những nơi này **xin đi chậm và quan sát kỹ** — biết trước là tránh được.

Phát hiện điểm nguy hiểm chưa có trong danh sách: **gửi ý kiến** để đơn vị bổ sung. Trang này còn có **dự báo mưa 24 giờ** và các tuyến đường hay ngập.`,
      link: [{ nhan: 'Mở trang Điểm đen', duong: TRANG.diemDen }],
      them: ['du-bao-mua', 'tai-nan-giao-thong'],
    },
    {
      id: 'du-bao-mua',
      hoi: 'Dự báo mưa, đường ngập xem ở đâu?',
      hoiEn: 'Will it rain today?',
      tu: [
        ['!bão', 2.5], ['!có bão', 4], ['!mưa', 2], ['có mưa không', 4], ['có bão không', 4],
        ['dự báo mưa', 4], ['trời mưa', 3], ['có mưa', 3], ['mưa lớn', 3], ['mưa bão', 3], ['cơn bão', 3], ['bão lũ', 3], ['ngập', 3], ['đường ngập', 4], ['ngập nước', 4], ['đường hay ngập', 4], ['nguy cơ ngập', 4], ['mưa to', 3],
        ['thời tiết', 3], ['mức cảnh báo', 4], ['mức nguy hiểm', 3], ['đang ngập', 3], ['flood', 3], ['rain', 2], ['weather', 3],
        ['đường nào đang ngập', 4], ['đường nào ngập', 4], ['will it rain', 4], ['rain today', 4], ['rain forecast', 4],
        ['flooded', 3], ['flooding', 3],
      ],
      tru: ['hà nội', 'đà nẵng', 'hải phòng', 'cần thơ', 'huế', 'đà lạt', 'nha trang', 'vũng tàu', 'sa pa', 'miền bắc', 'miền trung', 'miền tây', 'nước ngoài', 'thế giới', 'đầu gối', 'tới đầu', 'trước nhà', 'nhà tôi', 'báo ngập', 'phản ánh ngập', 'báo ở đâu', 'phản ánh', 'ngập + báo', 'cống', 'nghẹt', 'đề nghị', 'lâu rồi'],
      mau: ['Dự báo mưa', 'Tuyến đường nào hay ngập', 'Mưa lớn có ngập không', 'Hôm nay có mưa không', 'Dự báo mưa ở đâu', 'Đường nào hay ngập', 'Tuần này mưa lớn không'],
      dap: () => phanMua(false) ?? `Trang **Điểm đen** có khung **"Dự báo mưa 24 giờ tới"** với 4 mức:
- **Bình thường** — không có mưa đáng kể.
- **Theo dõi** — có thể mưa vừa; chỗ trũng có thể đọng nước, đi chậm.
- **Cảnh báo** — mưa to; tuyến hay ngập có thể bị ngập, hạn chế đi qua.
- **Nguy hiểm** — mưa rất to, nguy cơ ngập sâu diện rộng; hạn chế ra đường, tránh chỗ nước sâu, chảy xiết, tránh xa cột điện, trạm biến áp.

Bên dưới là danh sách **tuyến đường hay ngập**; tuyến ghi **"Đang ngập"** là do cán bộ xác nhận. Dự báo tự động **có thể sai lệch**, nhất là mưa dông — bản tin chính thức là của Trung tâm Dự báo khí tượng thuỷ văn quốc gia (phát trên truyền hình, đài phát thanh).`,
      dapEn: () => phanMua(true) ?? `The **Điểm đen** (black spots) page has a **24-hour rain forecast** with 4 levels: **Normal**, **Watch**, **Warning** (heavy rain — roads that often flood may flood) and **Danger** (very heavy rain — deep, widespread flooding possible). Below it is the list of roads that often flood; roads marked **"Đang ngập"** (flooded) were confirmed by officers. Automatic forecasts can be wrong, especially for thunderstorms — the official bulletin comes from Vietnam's National Centre for Hydro-Meteorological Forecasting (on TV and radio).`,
      link: [{ nhan: 'Mở trang Điểm đen', nhanEn: 'Open the Điểm đen page', duong: TRANG.diemDen }],
      them: ['bao-ngap', 'diem-den'],
    },
    {
      id: 'bao-ngap',
      hoi: 'Đường nhà tôi đang ngập thì báo ở đâu?',
      tu: [
        ['ngập tới', 4], ['ngập đến', 4], ['ngập sâu', 4], ['ngập + đầu gối', 4], ['ngập + rồi', 3], ['nhà tôi + ngập', 3], ['trước nhà + ngập', 4],
        ['báo ngập', 4], ['phản ánh ngập', 4], ['đường bị ngập', 4], ['ngập trước nhà', 4], ['nước ngập', 3], ['cống nghẹt', 4], ['tắc cống', 4],
        ['cống thoát nước', 4], ['thoát nước', 3], ['bị nghẹt', 4], ['nghẹt', 3], ['hẻm + ngập', 4],
        ['ngập + báo', 4], ['ngập + phản ánh', 4],
      ],
      mau: ['Đường đang ngập nước', 'Cống bị nghẹt', 'Phản ánh ngập nước', 'Đường nhà tôi đang ngập', 'Cống bị tắc', 'Báo ngập ở đâu', 'Nước ngập tới đầu gối'],
      dap: () => kem(`- **Có nguy hiểm ngay** (dây điện đứt rơi xuống nước, cây đổ đè người, nước chảy xiết cuốn người): gọi **114** (cứu nạn) hoặc **113**.
- **Không gấp**: gửi qua **Gửi ý kiến**, nhóm **Phản ánh, kiến nghị** — ghi rõ đoạn đường, khu phố, mức nước, kèm ảnh và **gửi vị trí** nếu đang đứng tại chỗ.

Khi một tuyến được cán bộ xác nhận **đang ngập**, trang **Điểm đen** hiện nhãn **"Đang ngập"** để bà con tránh.`, phanBaoNgap()),
      link: [MO_GUI],
      them: ['du-bao-mua', 'gui-vi-tri'],
    },
    {
      id: 'ha-tang',
      hoi: 'Đèn đường hỏng, đường hư, cây đổ thì báo ở đâu?',
      hoiEn: 'Where do I report a broken street light, a pothole or a fallen tree?',
      tu: [
        ['hố sâu', 4], ['rào chắn', 3], ['đào đường', 4], ['lô cốt', 4], ['chập chờn', 3], ['đèn + chập chờn', 4], ['mất đèn', 3],
        ['đèn đường', 4], ['đèn đường hỏng', 4], ['đèn đường tắt', 4], ['tắt đèn', 2.5], ['đèn chiếu sáng', 4], ['lắp đèn', 4], ['lắp thêm đèn', 4],
        ['thiếu đèn', 4], ['tối om', 3],
        ['ổ gà', 4], ['ổ voi', 4], ['đường lún', 4], ['bị lún', 3], ['sụt lún', 4], ['đường hư', 4], ['đường bị hư', 4], ['đường xuống cấp', 4],
        ['sửa đường', 4], ['sửa lại đường', 4], ['đường bị lún', 4], ['mặt đường', 3],
        ['cây đổ', 4], ['cây ngã', 4], ['cây nghiêng', 4], ['cây + nghiêng', 3], ['cây + đổ', 3], ['cành cây', 3], ['tỉa cây', 4],
        ['đứt dây điện', 4], ['dây điện đứt', 4], ['dây điện', 3], ['cột điện', 3],
        ['thùng rác', 4], ['nhiều rác', 3], ['đống rác', 4], ['bãi rác', 4], ['rác', 1.5],
        ['gờ giảm tốc', 4], ['biển báo', 3], ['nắp cống', 4], ['hố ga', 4], ['vỉa hè hư', 4], ['vỉa hè bể', 4],
        ['nhà văn hoá', 3], ['nhà văn hóa', 3], ['bị dột', 3], ['dột', 2], ['hạ tầng', 4], ['công trình công cộng', 4],
        ['street light', 4], ['pothole', 4], ['fallen tree', 4],
      ],
      tru: ['mạng', 'wifi', '4g', 'sóng', 'báo ngập', 'đường ngập', 'đang ngập', 'tin rác', 'tin nhắn rác', 'cuộc gọi rác', 'thư rác'],
      mau: ['Đèn đường bị hỏng', 'Đường bị sụt lún', 'Cây đổ chắn đường', 'Dây điện bị đứt', 'Nắp cống bị mất', 'Đèn đường hẻm nhà tôi tắt cả tuần', 'Đường trước chợ nhiều ổ gà', 'Cây xanh bị nghiêng sắp đổ', 'Đề nghị đặt gờ giảm tốc ở đầu hẻm'],
      dap: `Bà con gửi qua **Gửi ý kiến**, nhóm **Phản ánh, kiến nghị**: ghi rõ **vị trí** (số nhà, hẻm, đoạn đường, khu phố), hiện trạng, kèm **ảnh**; đang đứng tại chỗ thì bấm **gửi vị trí**.

Đèn đường, mặt đường, cây xanh, rác thải, công trình công cộng thường do cơ quan khác giải quyết; kết quả hoặc lý do hiện ở trang **Tra cứu** theo mã của bà con.

**Có nguy hiểm ngay** (dây điện đứt rơi xuống đường, cây đổ đè người, hố sâu không rào chắn): tránh xa, báo người xung quanh và gọi **113** hoặc trực ban **${trucBan}**.`,
      dapEn: `Use **Submit report** and choose the category **Phản ánh, kiến nghị** (local issues). Give the exact **location** (house number, alley, street), describe the problem and add a **photo**; if you are on the spot, tap **share location**.

Street lights, road surfaces, trees, rubbish and public buildings are usually handled by other agencies; the outcome or the reason appears on the **Track** page.

**Immediate danger** (a fallen power line, a tree on someone, an open hole): keep away, warn people nearby and call **113** or the duty desk **${trucBan}**.`,
      link: [MO_GUI],
      them: ['gui-vi-tri', 'dinh-kem-anh', 'chon-nhom'],
    },
    {
      id: 'tin-tuc',
      hoi: 'Mục Tin tức có những gì?',
      tu: [
        ['tin cảnh báo', 4], ['cảnh báo mới', 4], ['tin mới nhất', 4], ['bản tin', 4], ['thông tin mới', 3], ['có gì mới', 3], ['tin tức mới', 4],
        ['tin tức', 4], ['tin mới', 3], ['bài viết', 3], ['tin an ninh', 4], ['văn bản mới', 4], ['hướng dẫn thủ tục', 3], ['tin hôm nay', 4],
        ['đọc tin', 3], ['news', 3], ['tin mới nhất hôm nay', 4],
      ],
      tru: ['!bão', '!mưa', 'thời tiết', 'tin nhắn', 'tin báo', 'gửi tin'],
      mau: ['Tin tức an ninh', 'Có tin mới không', 'Xem tin cảnh báo', 'Xem tin tức ở đâu', 'Có tin an ninh mới không', 'Đọc bài cảnh báo', 'Văn bản mới'],
      dap: () => kem(phanTinTuc(false), `Mục **Tin tức & Pháp luật** có 4 chủ đề: **Tin an ninh**, **Cảnh giác** (thủ đoạn lừa đảo mới), **Hướng dẫn thủ tục**, **Văn bản mới**.
- Lọc nhanh: **Tất cả**, **Hôm nay**, **Trong tuần** (nút hiện số tin mới).
- Mỗi bài có nút **Nghe** để máy đọc to; có nút nghe lần lượt các tiêu đề.`),
      link: [{ nhan: 'Mở Tin tức', duong: TRANG.tinTuc }],
      them: ['canh-giac-lua-dao', 'doc-to'],
    },

    /* ===================================================================== */
    /* VIỆC HAY BÁO — hướng dẫn chọn nhóm, ghi gì                               */
    /* ===================================================================== */
    {
      id: 'bao-tin-toi-pham',
      hoi: 'Báo tin trộm cắp, ma tuý, đánh bạc thế nào?',
      tu: [
        ['đánh nhau', 3], ['vụ đánh nhau', 4], ['bị đe doạ', 3], ['đe doạ + tin nhắn', 4], ['nhắn tin + đe doạ', 4], ['gọi điện + đe doạ', 4],
        ['điện thoại bị giật', 4], ['bị giật + điện thoại', 4], ['bị giật đồ', 4], ['giật đồ', 4], ['giật ví', 4], ['xe vô chủ', 4], ['xe + không ai lấy', 4], ['xe + bỏ lại', 3.5], ['xe lạ', 3],
        ['hút chích', 4], ['tụ tập + hút', 3], ['hút + ma tuý', 4], ['hút cỏ', 4], ['đánh bài', 4], ['đánh bài ăn tiền', 4], ['ăn tiền', 3], ['sát phạt', 4], ['bài bạc', 4], ['chơi bài', 3],
        ['đột nhập', 3], ['theo dõi nhà', 4], ['rình rập', 4], ['lảng vảng', 3], ['có người + theo dõi', 3], ['đòi nợ', 3], ['chửi bới', 2], ['khủng bố + người thân', 4], ['vay qua ứng dụng', 4], ['ứng dụng vay', 4], ['app vay', 4], ['vay app', 4], ['vay online', 4], ['đua nhau', 3], ['không biển số', 3], ['hàng nhái', 4], ['hàng lậu', 4], ['hàng cấm', 4], ['bán hàng cấm', 4], ['robbery', 4], ['theft', 4], ['stolen', 4], ['drugs', 4], ['gambling', 4], ['report a crime', 4],
        ['trộm', 2], ['trộm cắp', 4], ['mất trộm', 4], ['bị trộm', 4], ['trộm xe', 4], ['cướp giật', 4], ['bị cướp', 3], ['ma tuý', 4], ['ma túy', 4],
        ['bán ma tuý', 4], ['sử dụng ma tuý', 4], ['!chơi đá', 4], ['!hút đá', 4], ['bay lắc', 4], ['đánh bạc', 4], ['!số đề', 4], ['cá độ', 4], ['đá gà', 4],
        ['xóc đĩa', 4], ['cho vay nặng lãi', 4], ['tín dụng đen', 4], ['đòi nợ thuê', 4], ['khủng bố đòi nợ', 4], ['mại dâm', 4], ['buôn lậu', 4],
        ['hàng giả', 4], ['vũ khí', 3], ['đua xe', 4], ['cố ý gây thương tích', 4], ['hành hung', 4], ['tố giác tội phạm', 4], ['tố giác', 3],
        ['báo tin', 2], ['đối tượng khả nghi', 4], ['người lạ khả nghi', 4], ['tụ tập đánh nhau', 4],
        /* Trộm, cướp, cưỡng đoạt */
        ['kẻ trộm', 3], ['tên trộm', 3], ['bẻ khoá', 4], ['trộm chó', 4], ['cẩu tặc', 4], ['móc túi', 4], ['giật điện thoại', 4], ['giật túi', 4],
        ['giật dây chuyền', 4], ['trấn lột', 4], ['cưỡng đoạt', 4], ['tống tiền', 4], ['bảo kê', 4],
        /* Cờ bạc. "số đề", "lô đề" bỏ dấu trùng chữ thường ("số để liên hệ") -> chỉ tính khi gõ đúng dấu.
           KHÔNG có "ghi đề": "ghi đề nghị" chứa trọn cụm đó */
        ['cờ bạc', 4], ['sới bạc', 4], ['cá cược', 4], ['nhà cái', 4], ['game bài', 4], ['đổi thưởng', 4], ['tài xỉu', 4], ['nổ hũ', 4], ['casino', 3],
        ['!lô đề', 4], ['!đánh đề', 4],
        /* Ma tuý và chất cấm */
        ['bóng cười', 4], ['nước vui', 4], ['cỏ mỹ', 4], ['thuốc lắc', 4], ['cần sa', 4], ['heroin', 4], ['tiêm chích', 4], ['chích hút', 4],
        ['con nghiện', 4], ['nghiện ma tuý', 4], ['thuốc lá điện tử', 4], ['vape', 3],
        /* Vũ khí, hung khí. "súng" bỏ dấu là "sung" (bổ sung) -> chỉ tính khi gõ đúng dấu */
        ['mang súng', 4], ['có súng', 3], ['giấu súng', 4], ['khẩu súng', 3], ['súng hơi', 4], ['súng tự chế', 3], ['!súng', 1.8],
        ['tàng trữ', 4], ['hung khí', 4], ['mã tấu', 4], ['dao kiếm', 4],
        /* Tín dụng đen, khủng bố đòi nợ */
        ['tạt sơn', 4], ['ném mắm tôm', 4], ['tạt mắm tôm', 4], ['ném chất bẩn', 4], ['khủng bố tinh thần', 4], ['vay lãi nặng', 4], ['lãi nặng', 3],
        /* Băng nhóm, hành hung */
        ['đánh hội đồng', 4], ['côn đồ', 4], ['chặn đường đánh', 4], ['chặn đường cướp', 4], ['đánh người', 3], ['đua xe trái phép', 4], ['bốc đầu', 3],
        /* Mua bán người, giữ người trái phép */
        ['buôn người', 4], ['mua bán người', 4], ['giữ không cho về', 4], ['không cho về', 3], ['truy nã', 4], ['đối tượng truy nã', 4],
      ],
      tru: ['đóng tiền', 'mất phí', 'tốn tiền', 'trả tiền', 'nộp tiền', 'tình hình', 'thống kê', 'bản đồ', 'nộp lại', 'giao nộp', 'súng săn', 'nộp súng', 'đem nộp', 'mang nộp', 'có biết tôi', 'biết tôi báo', 'biết ai báo', 'không bị trộm', 'tránh bị trộm', 'cách bảo vệ', 'bị chặn', 'phòng ngừa', 'phòng chống', 'cách chống', 'bị lừa', 'tố giác khác', 'tố giác và tố cáo', 'tố giác là gì', 'lộ tên', 'giấu tên', 'ẩn danh', 'lộ danh tính',
        'giao nộp', 'chơi đá bóng', 'chơi đá banh', 'chơi đá cầu', 'súng nước'],
      mau: ['Tố giác tội phạm', 'Báo trộm cắp', 'Tố giác đánh bạc', 'Phát hiện tội phạm thì báo ở đâu', 'Report a crime', 'Báo có người bán ma tuý', 'Tố giác ổ cờ bạc', 'Báo bị trộm xe', 'Trình báo bị đánh', 'Hàng xóm tôi bán ma tuý', 'Khu tôi có ổ cờ bạc', 'Nhà tôi vừa mất trộm xe máy tối qua', 'Tôi muốn tố giác một người buôn hàng cấm', 'Vụ đánh nhau hôm qua tôi muốn báo', 'Tôi bị đe doạ qua tin nhắn'],
      dap: `Chatbox **không nhận tin báo** — bà con gửi qua mục **Gửi ý kiến**, chọn nhóm **Tố giác tin báo**, để có **mã tra cứu** và được cán bộ xác minh, xử lý:
- Kể rõ **thời gian, địa điểm, sự việc, đặc điểm người liên quan** (biển số xe, quần áo, hướng đi…), kèm ảnh nếu có.
- Nhóm này **gửi ẩn danh được** — không cần tên, số điện thoại; cán bộ không xem được danh tính.

**Việc đang xảy ra** (đang trộm, đang đánh nhau, đang giao ma tuý…): gọi ngay **113**. Đừng tự đối mặt với người có hung khí.`,
      dapEn: `I can't take reports here. Use **Submit report** → category **"Tố giác tin báo"** (crime report): describe when, where, what and who (vehicle plates, clothing…), add photos. Crime reports **can be anonymous**. If it is happening **right now**, call **113**.`,
      link: [MO_GUI, GOI_113],
      them: ['gui-an-danh', 'viet-noi-dung', 'so-bi-tra-thu'],
    },
    {
      id: 'phan-anh-trat-tu',
      hoi: 'Phản ánh tiếng ồn, lấn chiếm, tụ tập thì gửi thế nào?',
      tu: [
        ['!ầm ĩ', 4], ['mở nhạc', 3], ['nhạc to', 4], ['quán bar', 3], ['vũ trường', 3], ['hát hò', 3], ['mở loa', 4], ['!ồn', 3], ['làm ồn', 4], ['gây ồn', 4], ['cắn người', 3], ['noise', 4], ['noisy', 4], ['loud music', 4],
        ['tiếng ồn', 4], ['ồn ào', 4], ['hát karaoke', 4], ['karaoke', 4], ['loa kẹo kéo', 4], ['mở nhạc to', 4], ['lấn chiếm', 4], ['lấn chiếm vỉa hè', 4],
        ['đậu xe', 3], ['đỗ xe', 3], ['chắn lối đi', 4], ['tụ tập', 3], ['thanh niên tụ tập', 4], ['xả rác', 4], ['rác thải', 3], ['vệ sinh môi trường', 4],
        ['chó thả rông', 4], ['nuôi chó', 3], ['xây dựng trái phép', 4], ['công trình ồn', 4], ['mất trật tự', 4], ['gây rối', 3], ['quậy phá', 3],
        ['hàng rong', 3], ['nhậu nhẹt', 3], ['say xỉn', 3],
        ['xe đậu', 3], ['đậu chắn', 4], ['đậu chặn', 4], ['chặn lối', 4], ['chặn hẻm', 4], ['xe vô chủ', 4], ['xe bỏ', 3], ['bỏ lâu ngày', 3],
        ['xe + bỏ ở', 3], ['xe + bỏ lâu', 3],
        ['xe chạy nhanh', 4], ['chạy quá nhanh', 4], ['xe + chạy + nhanh', 3], ['phóng nhanh', 4], ['chạy ẩu', 4], ['lạng lách', 4], ['nẹt pô', 4], ['nẹt bô', 4],
      ],
      tru: ['hút chích', 'chích hút', 'tiêm chích', 'đánh bài', 'ăn tiền', 'đang đánh', 'đang quậy phá', '!chơi đá', 'ma tuý', 'ma túy', 'bay lắc', 'bóng cười', 'đánh bạc', 'cờ bạc'],
      mau: ['Hát karaoke ồn ào ban đêm', 'Lấn chiếm vỉa hè', 'Thanh niên tụ tập gây mất trật tự', 'Đua xe trái phép', 'Phản ánh tiếng ồn', 'Hàng quán lấn chiếm vỉa hè', 'Thanh niên tụ tập gây rối', 'Nhà bên hát karaoke đến nửa đêm', 'Quán nhậu lấn chiếm hết vỉa hè', 'Thanh niên tụ tập nẹt bô mỗi tối'],
      dap: `Bà con gửi qua **Gửi ý kiến**, nhóm **Phản ánh, kiến nghị**:
- Ghi rõ **địa chỉ** (số nhà, khu phố), **thời gian, mức độ lặp lại** (tối nào cũng vậy, từ mấy giờ đến mấy giờ).
- Kèm **ảnh**; đang đứng tại chỗ thì bấm **gửi vị trí**.

Đang có đánh nhau, gây rối nguy hiểm: gọi **113**. Việc thuộc thẩm quyền cơ quan khác (ví dụ trật tự đô thị, môi trường), cán bộ sẽ trả lời và hướng dẫn qua trang Tra cứu.`,
      link: [MO_GUI],
      them: ['chon-nhom', 'gui-vi-tri', 'dinh-kem-anh'],
    },
    {
      id: 'khieu-nai-can-bo',
      hoi: 'Muốn khiếu nại, tố cáo cán bộ thì gửi thế nào?',
      tu: [
        ['cán bộ trả lời + không đúng', 4], ['cán bộ + không đúng sự thật', 4],
        ['hách dịch', 4], ['nhũng nhiễu', 4], ['cán bộ tiếp dân', 2], ['cán bộ + hách dịch', 4], ['cán bộ + thái độ', 4], ['cán bộ + quát', 4], ['cán bộ + chửi', 4], ['cán bộ + vô lễ', 4], ['cán bộ + bắt nạt', 4], ['cán bộ + làm khó', 4], ['công an + hách dịch', 4], ['công an + thái độ', 4], ['vô trách nhiệm', 3], ['thiếu trách nhiệm', 3], ['đùn đẩy', 4], ['đá qua đá lại', 4],
        ['khiếu nại', 4], ['tố cáo cán bộ', 4], ['khiếu nại cán bộ', 4], ['cán bộ sai phạm', 4], ['cán bộ hách dịch', 4], ['cán bộ nhũng nhiễu', 4],
        ['thái độ cán bộ', 4], ['vòi tiền', 4], ['cán bộ + đòi tiền', 4], ['đòi tiền', 1.5], ['không đồng ý quyết định', 4], ['quyết định xử phạt', 3], ['phản ánh cán bộ', 4], ['complaint', 3],
        ['thiếu tôn trọng', 4], ['thái độ', 3], ['quát nạt', 4], ['hống hách', 4], ['cửa quyền', 4], ['gây khó dễ', 4], ['làm khó', 3],
        ['hẹn đi hẹn lại', 4], ['hẹn lần hẹn lượt', 4], ['nhắc nhở cán bộ', 4], ['cán bộ + nhắc nhở', 3],
      ],
      tru: ['bị lừa', 'xưng công an', 'trang web'],
      mau: ['Tố cáo cán bộ nhũng nhiễu', 'Không đồng ý quyết định xử phạt', 'Khiếu nại cán bộ', 'Cán bộ thái độ không tốt', 'Tố cáo cán bộ đòi tiền', 'Làm đơn tố cáo cán bộ'],
      dap: `Gửi qua **Gửi ý kiến**, nhóm **Khiếu nại, tố cáo**:
- Nêu rõ **sự việc, thời gian, địa điểm**, cán bộ hoặc bộ phận liên quan (nếu biết), và **bà con đề nghị gì**.
- Đính kèm **đơn, quyết định, biên bản** dạng **PDF/Word** (tối đa 3 tệp) hoặc ảnh.
- Nhóm này **cần họ tên và số điện thoại thật** (xác minh số); **không gửi ẩn danh được**.

Theo dõi kết quả bằng **mã tra cứu**. Bà con cũng có thể đến trụ sở hoặc gọi trực ban **${trucBan}**.`,
      link: [MO_GUI],
      them: ['to-giac-hay-to-cao', 'dinh-kem-tai-lieu'],
    },
    {
      id: 'de-xuat-kien-nghi',
      hoi: 'Muốn kiến nghị, góp ý hay cảm ơn cán bộ thì gửi ở đâu?',
      hoiEn: 'How do I send a suggestion, or thank the officers?',
      tu: [
        ['gửi lời khen', 4], ['khen + công an', 4], ['khen + cán bộ', 4],
        ['kiến nghị', 3], ['đề nghị', 2], ['kiến nghị với công an', 4], ['đề xuất với công an', 4], ['góp ý cho công an', 4], ['góp ý cho đơn vị', 4],
        ['sổ góp ý', 4], ['hòm thư góp ý', 4], ['hộp thư góp ý', 4], ['tăng cường tuần tra', 4], ['tuần tra', 2.5], ['lắp camera', 4],
        ['thư cảm ơn', 4], ['cảm ơn cán bộ', 4], ['cảm ơn công an', 4], ['khen ngợi', 4], ['khen cán bộ', 4], ['biểu dương', 4], ['tuyên dương', 4],
        ['thư khen', 4], ['thank the officers', 4], ['suggestion', 3],
      ],
      tru: ['trang web', 'tố cáo', 'khiếu nại'],
      mau: ['Kiến nghị lắp camera', 'Đề nghị tăng cường tuần tra', 'Gửi thư cảm ơn cán bộ', 'Góp ý về an ninh khu phố', 'Đề nghị tăng cường tuần tra ban đêm', 'Tôi muốn gửi lời cảm ơn tổ tuần tra', 'Kiến nghị lắp camera ở đầu hẻm'],
      dap: `- **Kiến nghị về an ninh trật tự ở địa phương** (tăng tuần tra, lắp camera, xử lý điểm hay xảy ra vụ việc…): **Gửi ý kiến**, nhóm **Phản ánh, kiến nghị**.
- **Đề xuất giải pháp, góp ý cho đơn vị**, gửi **lời cảm ơn, khen ngợi** cán bộ: **Gửi ý kiến**, nhóm **Đề xuất, thắc mắc** — ghi rõ cán bộ, tổ công tác, sự việc nếu có.

Bà con cũng có thể đến trụ sở ${tenNgan} trong giờ làm việc.`,
      dapEn: `Use **Submit report**:
- **Local security suggestions** (more patrols, cameras, trouble spots): category **Phản ánh, kiến nghị**.
- **Ideas for the unit, or thanks to an officer or team**: category **Đề xuất, thắc mắc** — name the officer, team or event if you can.

You can also visit the ward police office during working hours.`,
      link: [MO_GUI],
      them: ['chon-nhom', 'den-tru-so'],
    },
    {
      id: 'gop-y-trang-web',
      hoi: 'Góp ý cho trang web này ở đâu?',
      tu: [
        ['nên có', 3], ['trang web nên', 4], ['web nên', 4], ['đề xuất + trang web', 4],
        ['nên có thêm', 4], ['thêm chức năng', 4], ['chức năng', 1.5], ['nên bổ sung', 3],
        ['góp ý', 3], ['góp ý trang web', 4], ['góp ý cho web', 4], ['đề xuất cải tiến', 4], ['ý tưởng', 2], ['đề xuất', 2], ['web nên thêm', 4],
        ['báo lỗi trang', 4], ['feedback', 3],
      ],
      tru: ['gửi ý kiến ngay'],
      mau: ['Trang web nên thêm chức năng', 'Báo lỗi trên trang', 'Góp ý cho trang web', 'Báo lỗi trang web', 'Ý kiến đóng góp cho trang'],
      dap: `Bà con gửi qua **Gửi ý kiến**, nhóm **Đề xuất, thắc mắc** — ghi rõ trang nào, chỗ nào chưa tiện, đề xuất gì. Đơn vị ghi nhận để cải tiến. Cảm ơn bà con đã góp ý!`,
      link: [MO_GUI],
      them: ['chon-nhom'],
    },
    {
      id: 'phong-ngua-trom',
      hoi: 'Làm sao phòng ngừa trộm cắp?',
      tu: [
        ['vắng nhà', 4], ['đi vắng', 4], ['không ai trông', 4], ['nhà không ai', 3],
        ['khỏi trộm', 4], ['về quê + trộm', 4],
        ['không bị trộm', 4], ['bảo vệ xe', 4], ['chống mất trộm', 4], ['cách bảo vệ', 3], ['tránh bị trộm', 4], ['để không bị trộm', 4],
        ['chống trộm', 4], ['đi du lịch + trộm', 4], ['đi vắng', 3], ['giữ nhà', 3], ['camera chống trộm', 4],
        ['phòng ngừa trộm', 4], ['phòng chống trộm', 4], ['chống trộm', 4], ['cách chống trộm', 4], ['giữ xe', 2], ['khoá xe', 3], ['khóa xe', 3],
        ['phòng ngừa', 3], ['đi vắng', 3], ['đi xa nhà', 3], ['camera', 2],
      ],
      mau: ['Lắp camera chống trộm', 'Cách phòng trộm', 'Đi vắng giữ nhà thế nào', 'Chống trộm xe máy'],
      dap: `Vài lời nhắc từ công an:
- Xe để trong nhà phải **khoá cổ, khoá phụ**; ra ngoài gửi xe ở nơi có người trông, không để chìa trên xe.
- **Khoá cửa, cổng** cả ban ngày; đi vắng dài ngày nhờ hàng xóm để ý, không khoe lịch đi chơi trên mạng.
- Không để tài sản, túi xách lộ ra khi đi xe; không đeo trang sức đắt tiền nơi vắng.
- Lắp **camera, đèn chiếu sáng** ở lối vào nếu có thể.
- Thấy **người lạ khả nghi** lảng vảng: báo trực ban **${trucBan}**.

Mục **Tin tức → Cảnh giác** có thêm nhiều thủ đoạn mới.`,
      link: [{ nhan: 'Xem Tin tức', duong: TRANG.tinTuc }],
      them: ['bao-tin-toi-pham', 'canh-giac-lua-dao'],
    },
    {
      id: 'phong-chay',
      hoi: 'Phòng cháy trong nhà thế nào?',
      tu: [
        ['bình gas', 4], ['lưu ý + gas', 4], ['dùng gas', 4], ['an toàn gas', 4], ['bếp gas', 4],
        ['bình chữa cháy', 4], ['bình cứu hoả', 4], ['bình cứu hỏa', 4], ['fire extinguisher', 4],
        ['phòng cháy', 4], ['phòng cháy chữa cháy', 4], ['pccc', 4], ['bình chữa cháy', 4], ['chập điện', 3], ['chống cháy', 4], ['thoát nạn', 4],
        ['lối thoát hiểm', 4], ['mùi gas', 4], ['rò rỉ gas', 4], ['gas rò rỉ', 4], ['xì gas', 4],
      ],
      mau: ['Dùng bình chữa cháy', 'Ngửi thấy mùi gas phải làm gì', 'Phòng cháy trong nhà', 'Dùng bình gas an toàn', 'Thoát hiểm khi cháy', 'Bình chữa cháy dùng sao'],
      dap: `- **Có cháy: gọi ngay 114**, hô hoán mọi người, thoát ra ngoài theo lối gần nhất; khói nhiều thì cúi thấp, che mũi bằng khăn ướt.
- Không câu móc điện tuỳ tiện; **ngắt điện** thiết bị không dùng; không sạc xe điện qua đêm ở lối đi.
- Bếp gas: khoá van sau khi nấu; ngửi thấy mùi gas thì **không bật lửa, không bật tắt công tắc điện**, mở cửa cho thoáng.
- Nhà có **lối thoát nạn thứ hai** (không khoá chết song sắt), có bình chữa cháy và biết cách dùng.`,
      link: [{ nhan: 'Gọi 114', duong: 'tel:114' }],
      them: ['so-khan-cap'],
    },
    {
      id: 'nhat-duoc-do',
      hoi: 'Nhặt được của rơi thì giao cho ai?',
      tu: [
        ['lượm được', 4], ['found a wallet', 4], ['found + phone', 4],
        ['nhặt được', 4], ['của rơi', 4], ['nhặt được ví', 4], ['nhặt được điện thoại', 4], ['nhặt được giấy tờ', 4], ['tài sản đánh rơi', 4],
        ['trả lại người mất', 4], ['bắt được của rơi', 4], ['found a wallet', 4],
      ],
      mau: ['Nhặt được điện thoại', 'Của rơi nộp ở đâu', 'Lượm được giấy tờ người khác', 'Nhặt được ví', 'Lượm được điện thoại', 'Nhặt được tiền', 'Của rơi giao cho ai'],
      dap: `Cảm ơn bà con! Bà con **giao nộp cho Công an phường** (đến trụ sở ${ten}) hoặc Uỷ ban nhân dân phường gần nhất; nếu biết người mất là ai thì báo cho họ. Gọi trực ban **${trucBan}** để được hướng dẫn trước khi mang tới.

Giữ nguyên đồ vật, không tự ý sử dụng; ghi lại nơi, giờ nhặt được.`,
      link: [GOI_TRUC_BAN],
      them: ['mat-do-giay-to', 'lien-he'],
    },
    {
      id: 'mat-do-giay-to',
      hoi: 'Bị mất giấy tờ, ví, điện thoại thì báo thế nào?',
      tu: [
        ['mất hộ chiếu', 4], ['lost + passport', 4], ['lost my', 3], ['lost + id card', 4],
        ['giấy khai sinh', 3], ['mất giấy', 4], ['mất sổ', 3],
        ['căn cước bị mất', 4], ['bị mất + căn cước', 4], ['giấy tờ bị mất', 4],
        ['rơi + giấy phép', 4], ['mất + giấy phép', 4], ['mất bằng lái', 4], ['rơi bằng lái', 4], ['mất + bằng lái', 4],
        ['mất ví', 4], ['rơi ví', 4], ['mất bóp', 4], ['rớt ví', 4], ['rớt bóp', 4], ['rớt điện thoại', 4], ['rớt giấy tờ', 4], ['lost my wallet', 4], ['lost my phone', 4],
        ['mất giấy tờ', 4], ['mất căn cước', 4], ['mất cccd', 4], ['mất ví', 4], ['rơi ví', 4], ['mất điện thoại', 4], ['đánh rơi', 3],
        ['mất bằng lái', 4], ['mất giấy phép lái xe', 4], ['mất cà vẹt', 4], ['mất giấy đăng ký xe', 4], ['lost my wallet', 4], ['lost my phone', 4],
        ['rơi + giấy tờ', 4], ['mất + giấy tờ', 4], ['rơi điện thoại', 4],
      ],
      tru: ['code', 'phiếu', 'nhặt được', 'mã', 'pin'],
      mau: ['Mất giấy tờ tuỳ thân', 'Mất căn cước', 'Mất điện thoại báo ở đâu', 'Mất giấy tờ', 'Mất ví', 'Rơi điện thoại', 'Mất căn cước báo ở đâu'],
      dap: `- **Bị trộm, bị cướp** (không phải tự đánh rơi): báo qua **Gửi ý kiến** nhóm **Tố giác tin báo**, hoặc gọi **113** nếu vừa xảy ra.
- **Tự đánh rơi**: có thể nhờ trực ban **${trucBan}** xem có ai giao nộp chưa.
- **Mất thẻ căn cước**: làm thủ tục **cấp lại** tại cơ quan công an hoặc trên **Cổng dịch vụ công / ứng dụng VNeID**.
- **Mất điện thoại**: gọi nhà mạng khoá SIM, gọi ngân hàng khoá ứng dụng ngân hàng, đổi mật khẩu.

Giấy tờ khác (bằng lái, giấy đăng ký xe…): xem hướng dẫn cấp lại trên Cổng dịch vụ công hoặc gọi trực ban.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }, GOI_TRUC_BAN],
      them: ['thu-tuc-can-cuoc', 'bao-tin-toi-pham'],
    },

    /* ===================================================================== */
    /* THỦ TỤC HÀNH CHÍNH — chỉ hướng dẫn KÊNH, không liệt kê giấy tờ, lệ phí   */
    /* ===================================================================== */
    {
      id: 'thu-tuc-can-cuoc',
      hoi: 'Làm, đổi, cấp lại thẻ căn cước ở đâu?',
      tu: [
        ['làm lại căn cước', 4], ['làm lại cccd', 4],
        ['làm căn cước', 4], ['đổi căn cước', 4], ['cấp lại căn cước', 4], ['căn cước gắn chip', 4], ['id card', 4],
        ['căn cước', 4], ['căn cước công dân', 4], ['thẻ căn cước', 4], ['làm căn cước', 4], ['cấp lại căn cước', 4], ['đổi căn cước', 4],
        ['chứng minh nhân dân', 4], ['làm cccd', 4], ['cấp đổi', 3], ['sinh trắc học', 3], ['căn cước cho con', 4], ['identity card', 4],
      ],
      tru: ['mất', 'lừa', 'link'],
      mau: ['Đổi căn cước', 'Làm căn cước cho trẻ em', 'Làm căn cước ở đâu', 'Cấp lại căn cước bị mất', 'Làm căn cước cho con'],
      dap: `Từ ngày 01/7/2024 thẻ cấp mới gọi là **thẻ căn cước** (Luật Căn cước 2023); thẻ căn cước công dân còn hạn vẫn dùng được. Công dân **từ đủ 14 tuổi** phải làm thẻ; trẻ dưới 14 tuổi được cấp khi cha mẹ có nhu cầu.

Nơi làm: **cơ quan công an có thẩm quyền**, một số trường hợp nộp trực tuyến được trên **Cổng dịch vụ công quốc gia** hoặc ứng dụng **VNeID**. Giấy tờ cần mang, lệ phí, nơi làm cụ thể tuỳ trường hợp — bà con gọi trực ban **${trucBan}** để được hướng dẫn đúng, tránh đi lại nhiều lần.

Trang này **không nhận hồ sơ thủ tục hành chính**.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }, GOI_TRUC_BAN],
      them: ['vneid', 'thu-tuc-cu-tru', 'thu-tuc-khac'],
    },
    {
      id: 'thu-tuc-cu-tru',
      hoi: 'Đăng ký tạm trú, thường trú làm thế nào?',
      tu: [
        ['tạm trú', 4], ['thường trú', 4], ['đăng ký tạm trú', 4], ['đăng ký thường trú', 4], ['tạm vắng', 4], ['khai báo tạm vắng', 4], ['lưu trú', 4],
        ['thông báo lưu trú', 4], ['cư trú', 4], ['hộ khẩu', 4], ['sổ hộ khẩu', 4], ['nhập hộ khẩu', 4], ['chuyển hộ khẩu', 4], ['xác nhận cư trú', 4],
        ['thuê trọ', 3], ['phòng trọ', 3], ['khách ở lại', 3], ['residence registration', 4],
      ],
      mau: ['Khai báo tạm vắng', 'Xác nhận thông tin cư trú', 'Đăng ký tạm trú', 'Đăng ký thường trú', 'Đăng ký tạm vắng', 'Xác nhận cư trú'],
      dap: `- **Sổ hộ khẩu, sổ tạm trú giấy đã hết giá trị**; thông tin cư trú nay nằm trong Cơ sở dữ liệu về cư trú, xem được trên ứng dụng **VNeID**.
- **Đăng ký tạm trú**: theo Luật Cư trú, đến sinh sống ngoài nơi thường trú (đi làm, đi học, thuê trọ…) **từ 30 ngày trở lên** thì phải đăng ký.
- **Có người đến ở lại** (khách, người thân ngủ lại): chủ nhà **thông báo lưu trú** — làm được trên VNeID.
- **Khai báo tạm vắng** chỉ bắt buộc với một số trường hợp theo Luật Cư trú — hỏi trực ban xem mình có thuộc diện không.

Các thủ tục cư trú nộp được **trực tuyến** trên **Cổng dịch vụ công quốc gia**, ứng dụng **VNeID**, hoặc tại **Công an phường**. Giấy tờ cụ thể tuỳ trường hợp — gọi trực ban **${trucBan}** để được hướng dẫn.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }, GOI_TRUC_BAN],
      them: ['vneid', 'thu-tuc-can-cuoc', 'thu-tuc-khac'],
    },
    {
      id: 'vneid',
      hoi: 'Tài khoản định danh điện tử VNeID làm thế nào?',
      tu: [
        ['định danh', 3], ['mức 2', 4], ['định danh mức 2', 4],
        ['vneid', 4], ['định danh điện tử', 4], ['tài khoản định danh', 4], ['định danh mức 2', 4], ['mức 2', 3], ['kích hoạt vneid', 4],
        ['quên mật khẩu vneid', 4], ['đăng nhập vneid', 4], ['ví giấy tờ', 3],
      ],
      tru: ['gọi điện', 'yêu cầu cài', 'đường link', 'cài lại', 'link', 'giả'],
      mau: ['Kích hoạt định danh mức 2', 'Cài VNeID', 'Làm VNeID', 'Định danh mức 2', 'Quên mật khẩu VNeID', 'Tài khoản VNeID bị khoá'],
      dap: `**VNeID** là ứng dụng định danh điện tử của Bộ Công an — chỉ tải từ **App Store** hoặc **Google Play**.
- Tài khoản **mức 2** được đăng ký tại **cơ quan công an** (thường làm cùng lúc làm thẻ căn cước); sau đó bà con tự **kích hoạt** trên ứng dụng.
- Quên mật khẩu, đổi số điện thoại, lỗi kích hoạt: dùng chức năng trên ứng dụng, hoặc mang thẻ căn cước đến **Công an phường** để được hỗ trợ.

⚠️ Cán bộ **không** gọi điện hướng dẫn cài VNeID qua đường link, không hỏi mật khẩu hay mã OTP.`,
      link: [GOI_TRUC_BAN],
      them: ['lua-dao-vneid', 'thu-tuc-can-cuoc'],
    },
    {
      id: 'ly-lich-tu-phap',
      hoi: 'Làm phiếu lý lịch tư pháp ở đâu?',
      tu: [
        ['phiếu lý lịch', 4], ['criminal record', 4],['lý lịch tư pháp', 4], ['lý lịch', 3], ['phiếu lý lịch', 4], ['xác nhận không tiền án', 4], ['tiền án tiền sự', 4], ['criminal record', 4]],
      mau: ['Lý lịch tư pháp làm ở đâu', 'Làm lý lịch tư pháp', 'Xin phiếu lý lịch tư pháp', 'Lý lịch tư pháp số 2'],
      dap: `Phiếu lý lịch tư pháp **không cấp qua trang này**. Bà con tra thủ tục và nộp trực tuyến trên **Cổng dịch vụ công quốc gia** hoặc ứng dụng **VNeID**, hoặc gọi trực ban **${trucBan}** để được chỉ đúng nơi nộp.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }],
      them: ['thu-tuc-khac'],
    },
    {
      id: 'dang-ky-xe',
      hoi: 'Đăng ký xe, sang tên xe làm ở đâu?',
      tu: [
        ['sang tên', 4], ['sang tên xe', 4], ['cà vẹt', 4], ['giấy đăng ký xe', 4],['đăng ký xe', 4], ['sang tên xe', 4], ['biển số xe', 3], ['bấm biển', 4], ['cà vẹt', 3], ['giấy đăng ký xe', 4], ['đổi biển', 4], ['thu hồi biển', 4]],
      tru: ['chụp', 'gửi kèm', 'đính kèm', 'ảnh', 'mất', 'trộm'],
      mau: ['Đăng ký xe mới', 'Mất giấy đăng ký xe', 'Đổi biển số', 'Đăng ký xe', 'Sang tên xe', 'Làm biển số xe', 'Mất cà vẹt'],
      dap: `Thủ tục đăng ký, sang tên xe nộp được **trực tuyến trên Cổng dịch vụ công quốc gia**; nơi bấm biển và nhận kết quả tuỳ loại xe và nơi đăng ký. Bà con gọi trực ban **${trucBan}** để biết Công an phường có giải quyết loại xe của mình không, tránh đi lại nhiều lần.

Trang này **không nhận hồ sơ** đăng ký xe.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }, GOI_TRUC_BAN],
      them: ['thu-tuc-khac', 'vi-pham-giao-thong'],
    },
    {
      id: 'vi-pham-giao-thong',
      hoi: 'Tra cứu phạt nguội, nộp phạt ở đâu?',
      tu: [
        ['phạt nguội', 4], ['nộp phạt', 4], ['bị phạt', 3], ['traffic fine', 4],
        ['phạt nguội', 4], ['tra cứu phạt', 4], ['nộp phạt', 4], ['vi phạm giao thông', 4], ['biên bản vi phạm', 4], ['bị phạt', 3], ['mức phạt', 4],
        ['phạt bao nhiêu', 4], ['tạm giữ xe', 4], ['traffic fine', 4],
      ],
      mau: ['Nộp phạt vi phạm giao thông', 'Xe bị phạt nguội', 'Tra cứu phạt nguội', 'Nộp phạt giao thông', 'Bị phạt nguội'],
      dap: `Trang này **không tra cứu vi phạm giao thông** và **không ghi mức phạt**. Bà con tra trên cổng thông tin chính thức của **Cục Cảnh sát giao thông**, nộp phạt qua **Cổng dịch vụ công quốc gia** hoặc theo hướng dẫn ghi trong biên bản/thông báo.

⚠️ Cẩn thận tin nhắn, cuộc gọi báo "phạt nguội" kèm **đường link nộp phạt** — đó thường là lừa đảo. Còn thắc mắc: gọi trực ban **${trucBan}**.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }],
      them: ['canh-giac-lua-dao', 'dang-ky-xe'],
    },
    {
      id: 'giao-nop-vu-khi',
      hoi: 'Giao nộp vũ khí, vật liệu nổ, pháo thế nào?',
      tu: [
        ['súng săn', 4], ['nộp lại súng', 4], ['nộp súng', 4], ['nộp + súng', 4], ['nộp lại + súng', 4], ['khẩu súng', 3],
        ['lựu đạn', 4], ['đạn', 3], ['đầu đạn', 4], ['vật nổ', 4], ['mìn', 3], ['súng cũ', 4],['giao nộp vũ khí', 4], ['nộp vũ khí', 4], ['vật liệu nổ', 4], ['giao nộp', 3], ['pháo nổ', 4], ['pháo', 3], ['súng tự chế', 4], ['công cụ hỗ trợ', 4], ['bom mìn', 4]],
      tru: ['có súng', 'cầm súng', 'đang'],
      mau: ['Nhà có súng cũ muốn nộp', 'Nộp pháo nổ', 'Phát hiện bom mìn cũ', 'Giao nộp vũ khí', 'Nhà có lựu đạn cũ', 'Giao nộp pháo', 'Nộp súng tự chế'],
      dap: `Bà con có vũ khí, vật liệu nổ, công cụ hỗ trợ, pháo không được phép tàng trữ thì **liên hệ Công an phường** để được hướng dẫn giao nộp — gọi trực ban **${trucBan}** trước khi mang tới. **Phát hiện bom mìn, vật nghi là chất nổ: không đụng vào**, đánh dấu khu vực, gọi **113**.

Biết người tàng trữ, mua bán trái phép: báo qua **Gửi ý kiến** nhóm **Tố giác tin báo** (gửi ẩn danh được).`,
      link: [GOI_TRUC_BAN],
      them: ['bao-tin-toi-pham'],
    },
    {
      id: 'thu-tuc-khac',
      hoi: 'Hỏi các thủ tục hành chính khác',
      tu: [
        ['thủ tục', 3], ['thủ tục hành chính', 4], ['hồ sơ cần những gì', 4], ['cần giấy tờ gì', 4], ['lệ phí', 3], ['mất bao lâu làm', 3],
        ['dịch vụ công', 4], ['nộp hồ sơ', 4], ['xin giấy xác nhận', 4], ['giấy xác nhận', 3], ['đặt lịch', 1.5], ['hẹn lịch', 3], ['tuyển dụng', 3], ['nghĩa vụ công an', 4],
      ],
      tru: ['cắt tóc', 'chức năng', 'trang web', 'nên có', 'khám', 'bệnh', 'bác sĩ', 'bệnh viện', 'nha khoa', 'spa', 'nhà hàng', 'căn cước', 'tạm trú', 'thường trú', 'lý lịch', 'đăng ký xe', 'phạt'],
      mau: ['Dịch vụ công trực tuyến', 'Thủ tục hành chính khác', 'Xin giấy xác nhận', 'Hồ sơ cần những gì', 'Làm thủ tục ở đâu'],
      dap: `Chatbox chỉ hướng dẫn chung, **không tiếp nhận hồ sơ** và không nắm được giấy tờ, lệ phí của từng trường hợp — quy định có thể thay đổi. Bà con:
- Tra thủ tục, nộp trực tuyến trên **Cổng dịch vụ công quốc gia** (dichvucong.gov.vn) hoặc ứng dụng **VNeID**.
- Gọi trực ban **${trucBan}**, hoặc đến trụ sở ${ten}${DV.gioLamViec ? ` (${DV.gioLamViec})` : ''}.
- Muốn hỏi bằng văn bản: **Gửi ý kiến** → nhóm **Đề xuất, thắc mắc**.`,
      link: [{ nhan: 'Cổng dịch vụ công', duong: DICH_VU_CONG }, GOI_TRUC_BAN],
      them: ['thu-tuc-can-cuoc', 'thu-tuc-cu-tru', 'gio-lam-viec'],
    },

    /* ===================================================================== */
    /* VIỆC TRỢ LÝ KHÔNG LÀM ĐƯỢC                                              */
    /* ===================================================================== */
    {
      id: 'nho-chuyen-loi',
      hoi: 'Nhờ chatbox chuyển lời, bảo cán bộ gọi lại cho tôi?',
      tu: [
        ['báo cho anh', 3], ['báo cho cán bộ', 4], ['báo cho cảnh sát khu vực', 4], ['nhắn với', 3],
        ['gọi lại cho tôi', 4], ['gọi cho tôi', 4], ['liên hệ lại với tôi', 4], ['liên hệ với tôi', 4], ['chuyển lời', 4], ['nhắn giúp', 4],
        ['báo giúp cán bộ', 4], ['số của tôi là', 4], ['số điện thoại của tôi là', 4], ['sđt của tôi là', 4], ['gặp cán bộ phụ trách', 4],
        ['cán bộ liên hệ', 3], ['call me back', 4],
      ],
      tru: ['có ai gọi lại', 'có gọi lại không', 'có ai', 'công khai', 'bị lộ', 'có bị', 'có biết'],
      mau: ['Nhắn cán bộ gọi lại cho tôi', 'Bảo cán bộ khu vực liên hệ tôi', 'Nhờ chuyển lời cho cán bộ', 'Bảo cán bộ gọi lại', 'Nhắn cán bộ giùm tôi'],
      dap: `Chatbox **không chuyển được lời nhắn hay số điện thoại** cho cán bộ — những gì bà con gõ ở đây chỉ nằm trên máy của bà con. Muốn cán bộ liên hệ:
- **Gửi ý kiến** và điền số điện thoại ở **bước 4** (cán bộ dùng số đó để phản hồi).
- Việc đã gửi: nhắn trong **phòng trao đổi** (Tra cứu → mã → mã PIN).
- Cần ngay: gọi trực ban **${trucBan}**; khẩn cấp **113**.`,
      link: [GOI_TRUC_BAN, MO_GUI],
      them: ['phong-trao-doi', 'gui-y-kien'],
    },
  ];

  return {
    chuDe,
    goiYMoDau: [
      'Cách gửi ý kiến?',
      'Gửi ẩn danh thế nào?',
      'Tra cứu kết quả ở đâu?',
      'Mất mã PIN phải làm sao?',
      'Thông tin của tôi có bị lộ không?',
      'Cảnh giác lừa đảo qua điện thoại',
      'Các số điện thoại khẩn cấp là số nào?',
    ],
    goiYMoDauEn: [
      'How do I send feedback or report something?',
      'Can I report anonymously?',
      'How do I track my case?',
      'What are the emergency numbers?',
    ],
    hoiLaiMoDau: 'Có phải bà con muốn hỏi một trong những việc dưới đây? Bấm vào câu gần đúng nhất, hoặc gõ lại câu hỏi ngắn gọn hơn.',
    hoiLaiMoDauEn: 'Did you mean one of these? Tap the closest one, or rephrase your question.',
    ngoaiPhamVi: `Xin lỗi bà con, câu này **nằm ngoài những gì tôi được soạn để trả lời**. Tôi là chatbox hỗ trợ của ${ten}, chỉ hướng dẫn cách dùng trang web: gửi ý kiến, tố giác, gửi ẩn danh, tra cứu, mã PIN, bảo mật, cảnh giác lừa đảo, số điện thoại cần gọi.

Việc cần người thật trả lời: gọi trực ban **${trucBan}**. Khẩn cấp: **113**.`,
    ngoaiPhamViEn: `Sorry, that's outside what I can answer. I'm the support chatbox of ${ten} and only explain how to use this website. For anything else, call the duty desk **${trucBan}**. Emergencies: **113**.`,
  };
}
