'use strict';
const { ma } = require('../../cong-cu');

const U1 = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
const M1 = 'b3f1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const M2 = '6a2e9f10-3c4b-4d5e-9f60-7182a3b4c5d6';

/* Năm câu dùng cho bài trùng gần đúng; độ giống tính bằng đúng doTuongDong của dự án */
const G = 'Tối qua khoảng 23 giờ có nhóm thanh niên tụ tập đua xe máy ở đường ven sông gần chợ, rú ga rất ồn và nguy hiểm cho người đi đường.';
const T = {
  dauCau: 'TỐI QUA khoảng 23 giờ có nhóm thanh niên tụ tập đua xe máy ở đường ven sông gần chợ — rú ga rất ồn và nguy hiểm cho người đi đường!!!',
  chao: 'Kính gửi quý cơ quan công an, tôi xin phản ánh: ' + G,
  khac: 'Chiều nay ở đầu hẻm 12 có hai người lạ chạy xe máy giật túi xách của một chị bán rau rồi chạy về phía cầu.',
  sua1: 'Tối qua khoảng 23 giờ có nhóm thanh niên tụ tập đua xe máy ở đường ven sông gần chợ, rú ga rất ồn và nguy hiểm cho bà con.',
  sua3: 'Đêm qua khoảng 11 giờ có nhóm thanh niên tụ tập đua xe máy ở đường ven sông gần chợ, rú ga ầm ĩ và nguy hiểm cho người đi đường.',
  sua4: 'Tối qua tầm 23 giờ có nhóm thanh niên tụ tập đua xe máy ở đường ven sông gần chợ, rú ga rất ồn ào và nguy hiểm cho người đi đường.'
};

const A = {
  maLanGui: U1, isAnonymous: false, category: 'trat_tu', content: G,
  fullName: 'Nguyễn Văn An', phone: '0938271645', wardId: 7, images: ['anh-1', 'anh-2'],
  turnstileToken: 'tt-aaa', veVao: 've-1', phieuMoForm: 'p-1', deviceId: M1
};
const daoKhoa = (o) => Object.fromEntries(Object.entries(o).reverse());
const boKhoa = (o, k) => { const c = { ...o }; delete c[k]; return c; };

const CO_SAN_81T = ma`
  // Có sẵn: hàm thử, không cần sửa
  function giong(a, b) { return dauVan(a) === dauVan(b); }
  function kieu(b) { return typeof dauVan(b); }
  function giongTep(n, i) {
    const a = Array.from({ length: n }, (_, k) => 'anh-' + k);
    const b = a.slice();
    b[i] = 'anh-khac';
    return giong({ content: 'x', images: a }, { content: 'x', images: b });
  }
`;

const GIAI_81T = ma`
  const TRAN_TEP = 20;

  /* Băm MỘT lượt: độ dài + phần đầu. Không đụng từng phần tử của mảng người ngoài gửi */
  const tep = (ds) => (Array.isArray(ds) ? [ds.length, JSON.stringify(ds.slice(0, TRAN_TEP))] : null);

  function dauVan(body) {
    const b = body || {};
    const anDanh = b.isAnonymous === true;            // chỉ true thật mới là ẩn danh
    return JSON.stringify([                           // mảng: thứ tự do mình đặt, không theo thân
      anDanh,
      b.category ?? null,
      b.content ?? null,
      anDanh ? null : [b.fullName ?? null, b.phone ?? null],
      b.wardId ?? null,
      tep(b.images)
    ]);
  }
`;

const CO_SAN_81T2 = ma`
  // Có sẵn (như duplicate.js, đã học ở ngày 36)
  const boDau = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const chuanHoaManh = (t) => boDau(String(t || '')).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const tapTu = (t) => new Set(chuanHoaManh(t).split(' ').filter((w) => w.length >= 2));
  function doTuongDong(a, b) {
    const A = tapTu(a), B = tapTu(b);
    if (!A.size || !B.size) return 0;
    let chung = 0;
    for (const w of A) if (B.has(w)) chung++;
    const hop = A.size + B.size - chung;
    const j = hop === 0 ? 0 : chung / hop;
    const nho = Math.min(A.size, B.size);
    if (nho >= 10 && chung / nho >= 0.9) return Math.max(j, chung / nho);
    return j;
  }
`;

const GIAI_81T2 = ma`
  const NGUONG_CHAN_CUNG_MANG = 0.75;
  const NGUONG_DANH_DAU = 0.85;
  const SO_TIN_CHIEN_DICH = 4;
  const KHONG = { chan: false, danhDau: false, ghiChu: '' };

  function xetTrung(moi, ganDay) {
    const chuanMoi = chuanHoaManh(moi?.noiDung).slice(0, 1000);
    if (chuanMoi.length < 20) return KHONG;           // quá ngắn: không đủ căn cứ
    const ds = Array.isArray(ganDay) ? ganDay : [];

    let naNa = 0;
    let caoNhat = 0;
    for (const r of ds) {
      const cu = String(r?.noiDung || '');
      if (!cu) continue;
      const chuanCu = chuanHoaManh(cu).slice(0, 1000);
      const diem = chuanCu === chuanMoi ? 1 : doTuongDong(chuanMoi, chuanCu);
      if (diem > caoNhat) caoNhat = diem;

      const cungMang = Boolean(r.mang && moi.mang && r.mang === moi.mang);
      if (cungMang && diem >= NGUONG_CHAN_CUNG_MANG) return { chan: true, danhDau: false, ghiChu: '' };
      if (!cungMang && diem >= NGUONG_DANH_DAU) naNa++;
    }

    if (naNa >= SO_TIN_CHIEN_DICH) {
      return { chan: false, danhDau: true,
        ghiChu: \`Nghi gửi hàng loạt: \${naNa} ý kiến nội dung tương tự từ các thiết bị khác nhau trong 24 giờ\` };
    }
    if (naNa > 0) {
      return { chan: false, danhDau: true,
        ghiChu: \`Có \${naNa} ý kiến nội dung tương tự trong 24 giờ (độ giống \${Math.round(caoNhat * 100)}%)\` };
    }
    return KHONG;
  }
`;

const KHONG = { chan: false, danhDau: false, ghiChu: '' };
const CHAN = { chan: true, danhDau: false, ghiChu: '' };
const TIN = (noiDung, mang) => ({ noiDung, mang });

/* Dữ liệu 81u: mỗi dòng của _kb là một địa bàn (số tin 30 phút qua, 7 ngày trước đó, cũ hơn 7 ngày, đúng mốc 30 phút) */
const NAP_81U = ma`
  CREATE TABLE tin (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ward_id INT NOT NULL,
    phut_truoc INT NOT NULL
  );
  CREATE TABLE _kb (ward_id INT, hien_tai INT, truoc_do INT, cu INT, bien INT);
  INSERT INTO _kb VALUES
    (1, 4, 70, 0, 0), (2, 5, 70, 0, 0), (3, 11, 1344, 0, 0), (4, 12, 1344, 0, 0), (5, 8, 1000, 0, 0),
    (6, 4, 40, 0, 5), (7, 6, 336, 2000, 0), (8, 10, 1100, 0, 0), (9, 5, 0, 0, 0), (10, 9, 1030, 0, 0);
  INSERT INTO tin (ward_id, phut_truoc)
    WITH RECURSIVE so(n) AS (SELECT 0 UNION ALL SELECT n + 1 FROM so WHERE n < 1999)
    SELECT k.ward_id, s.n % 30 FROM _kb k JOIN so s ON s.n < k.hien_tai
    UNION ALL SELECT k.ward_id, 30 + (s.n * 7) % 10050 FROM _kb k JOIN so s ON s.n < k.truoc_do
    UNION ALL SELECT k.ward_id, 10080 + s.n FROM _kb k JOIN so s ON s.n < k.cu
    UNION ALL SELECT k.ward_id, 30 FROM _kb k JOIN so s ON s.n < k.bien;
  DROP TABLE _kb;
`;

module.exports = {
  n: 81,
  muc_tieu: [
    'Phân biệt sáu chuyện “hai tin giống nhau” mà hệ thống xử lý khác hẳn nhau: gửi lại, trùng hệt, na ná cùng mạng, na ná khác mạng, cùng một vụ thật, đột biến địa bàn',
    'Hiểu dấu vân lần gửi: gồm gì, bỏ gì, và vì sao gửi lại trả đúng mã tra cứu, đúng PIN mà không lưu PIN',
    'Đặt ngưỡng theo nguồn: cùng mạng thì chặn, khác mạng thì chỉ đánh dấu; gộp sự kiện dùng ngưỡng thấp trong phạm vi hẹp',
    'Tính mức thường và ngưỡng đột biến bằng một câu SQL, tránh bẫy chia số nguyên'
  ],
  hoc: [
    { k: 'p', t: 'Hai tin giống nhau có thể là sáu chuyện khác nhau. Một người bấm gửi, mạng đứt, trình duyệt gửi lại. Một kẻ phá sửa vài chữ để lọt bộ lọc. Năm người hàng xóm cùng báo một vụ cháy. Nếu hệ thống chỉ có **một** câu trả lời cho “giống nhau” thì nó sai ở ít nhất bốn chuyện. Bài này đi qua từng chuyện, theo đúng thứ tự máy chủ xét.' },
    { k: 'bang', dau: ['Chuyện gì', 'Nhận ra bằng', 'Hệ thống làm gì'], dong: [
      ['Mạng đứt, trình duyệt gửi lại **đúng bản đơn đó**', 'cùng mã lần gửi, cùng dấu vân', '200, trả **đúng** mã tra cứu và PIN đã cấp'],
      ['Bấm gửi lại một bản giống hệt', 'băm nội dung, trong 1 giờ', '429 “bà con vừa gửi rồi”'],
      ['Cùng mạng, sửa nhẹ để né', 'chuẩn hoá mạnh + Jaccard, bao hàm', '429, mời mô tả tình tiết **mới**'],
      ['Khác mạng, nội dung na ná', 'như trên, ngưỡng cao hơn', 'không chặn, **đánh dấu** cho cán bộ'],
      ['Nhiều người báo cùng một vụ', 'cùng địa bàn, cùng nhóm, trong 30 phút, giống vừa phải', 'gộp vào một **nhóm sự kiện**'],
      ['Một địa bàn bỗng nhiều tin', 'so với mức thường 7 ngày', 'ghi **cảnh báo**, không chặn']
    ] },
    { k: 'p', t: 'Các con số ở trên là lúc viết bài. Đừng chép, hãy tự đọc: `grep -n "NGUONG\\|SO_TIN_COI\\|PHUT_GOM" server/src/lib/duplicate.js` và `grep -n "export const" server/src/lib/dot-bien.js`.' },

    { k: 'h', t: 'Thứ tự xét trong đường gửi ý kiến' },
    { k: 'so', t: [
      '**Đã thành đơn chưa?** Đọc mã lần gửi; nếu đã có đơn mang mã này thì trả lại luôn. Làm **trước** cổng vé và mọi giới hạn: lần gửi lại không tạo gì mới, chỉ đọc một dòng theo chỉ mục.',
      'Cổng vào, phiếu mở form, ràng buộc cơ bản, lá chắn văn bản ([[79]], [[28]]).',
      '**Giữ chỗ** ([[72]]), rồi **tra lại lần hai**: lần gửi lại chen vào lúc lần đầu đang lưu thì phải chờ ở chỗ giữ; tới đây lần đầu đã lưu xong.',
      'Trùng hệt trong 1 giờ, rồi trùng gần đúng, rồi giới hạn theo số và theo mạng ([[80]]).',
      'Ghi đơn. Đụng khoá duy nhất của cột mã lần gửi thì **tra lại lần ba**: một lần gửi cùng mã đã ghi trước.',
      'Sau khi ghi: xét đột biến, nối nhóm sự kiện. Lỗi ở bước này **không** được làm hỏng việc bà con đã gửi thành công.'
    ] },
    { k: 'du-an', t: 'Đếm số chỗ gọi hàm trả lại: `grep -n "traLaiNeuDaNhan" server/src/routes/submissions.js`. Một dòng là định nghĩa; các dòng còn lại ứng với bước 1, 3 và 5 ở trên.' },

    { k: 'h', t: 'Gửi lại: thêm dấu vân của cả lần gửi' },
    { k: 'p', t: 'Ở [[43]] bạn đã thấy phía trình duyệt: mỗi bản đơn mang một `maLanGui` (UUID v4), gửi lại thì mang đúng mã cũ. Phía máy chủ còn một câu hỏi: **cùng mã có chắc là cùng đơn?** Người dân có thể sửa đơn rồi bấm lại khi mã chưa kịp đổi. Vì vậy máy chủ lưu thêm **dấu vân**: một bản băm của mọi thứ có nghĩa trong lần gửi.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/lan-gui.js
      const TRAN_TEP = 20;
      const bamTep = (ds) => (Array.isArray(ds) ? [ds.length, sha256(JSON.stringify(ds.slice(0, TRAN_TEP)))] : null);

      export function dauVanLanGui(body) {
        const b = body || {};
        const anDanh = b.isAnonymous === true;
        const phan = [
          anDanh, b.category ?? null, b.content ?? null, b.normalizedContent ?? null,
          anDanh ? null : [b.fullName ?? null, b.phone ?? null, b.email ?? null],
          b.wardId ?? null, b.viTri ?? null, bamTep(b.images), bamTep(b.taiLieu),
        ];
        return hashIdentifier(\`lan-gui-dau:\${sha256(JSON.stringify(phan))}\`);
      }
    ` },
    { k: 'ds', t: [
      '**Có:** loại tin, nhóm, nội dung, danh tính, địa bàn, vị trí, tệp. Đổi bất kỳ thứ nào là một đơn khác.',
      '**Không có:** vé vào cổng, mã Turnstile, phiếu mở form, vé xác minh số, mã máy. Những thứ đó **đổi giữa hai lần thử** ([[79]]); đưa vào thì lần gửi lại nào cũng thành “khác”.',
      '**Ẩn danh thì danh tính là `null`**, kể cả khi trình duyệt có gửi kèm họ tên. Tin ẩn danh không lưu danh tính, dấu vân của nó cũng không được mang.',
      '**Một mảng, không phải một object.** Thứ tự các phần do máy chủ đặt. Băm `JSON.stringify(body)` thì thứ tự khoá do trình duyệt quyết định.',
      '**Tệp: độ dài mảng + 20 phần tử đầu, băm một lượt.** Băm từng phần tử của mảng người ngoài gửi là treo máy chủ: chú thích ghi 32 MB là khoảng 16 triệu phần tử. Máy chủ chỉ nhận vài tệp đầu, nên phần đầu cộng độ dài là đủ phân biệt.',
      '**Lưu bằng HMAC có pepper, miền riêng `lan-gui-dau:`** ([[76]]). Trong dấu vân có họ tên và số điện thoại; băm trần thì ai đoán được danh tính là thử được.'
    ] },
    { k: 'p', t: 'Có dấu vân, câu trả lời cho một lần gửi mang mã đã thấy là:' },
    { k: 'bang', dau: ['Tình huống', 'Trả lời'], dong: [
      ['Không có đơn nào mang mã này trong 24 giờ', 'đi tiếp như đơn mới'],
      ['Có đơn, **dấu vân lệch**', '409 `LAN_GUI_KHAC`, **không** trả mã tra cứu'],
      ['Cùng dấu vân, lần đầu **chưa lưu xong tệp**, đơn còn mới dưới 2 phút', '409 `DANG_GUI`: “chờ vài giây rồi thử lại, không cần điền lại”'],
      ['Cùng dấu vân', '200, `daNhanTruoc: true`, **đúng** mã tra cứu, **đúng** PIN; tệp nào không nhận được thì báo'],
      ['Cùng dấu vân, lần đầu chưa xong mà đã cũ (chết giữa chừng)', '200, nhưng báo **mọi** tệp là “chưa chắc đã nhận”, không báo “đủ cả”']
    ] },
    { k: 'p', t: 'Còn PIN thì sao? PIN phòng trao đổi chỉ trả **một lần** ([[78]]), CSDL chỉ giữ bản băm chậm của nó. Lần gửi lại không đọc được PIN cũ. Cách giải: với đơn có mã lần gửi, PIN **tính ra từ chính mã**: `HMAC(pepper, "lan-gui-pin:" + mã)` rồi lấy 6 số. Gửi lại thì tính lại, ra đúng PIN cũ, không UPDATE gì. Không đoán được, vì mã là UUID 122 bit chỉ trình duyệt người gửi biết, còn pepper là bí mật máy chủ.' },
    { k: 'luat', t: '“Mọi giới hạn đếm phải atomic.” Đường gửi lại cũng vậy: hai lần tra trước khi ghi chỉ để trả lời nhanh. Người quyết định cuối cùng là **ràng buộc `UNIQUE`** trên cột băm mã lần gửi. Hai yêu cầu cùng mã chạy song song thì CSDL chỉ cho một câu `INSERT` thành công, câu kia nhận lỗi trùng khoá và đi tra lại.' },
    { k: 'ds', t: [
      '**Thiếu cột** (chưa chạy tệp nâng cấp): coi như không có mã. Vẫn nhận ý kiến, chỉ không nhận ra lần gửi lại. Không bao giờ chặn tin vì tính năng này.',
      '**Dấu vân sống 24 giờ.** Bộ dọn xoá cả băm mã lẫn dấu vân sau đó, và xoá ngay khi đơn bị xoá danh tính: dấu vân có họ tên đã băm, người có pepper dùng nó **xác nhận** được một danh tính nghi ngờ. Học tiếp ở [[83]].'
    ] },

    { k: 'h', t: 'Trùng gần đúng: ngưỡng khác nhau theo nguồn' },
    { k: 'p', t: 'Chuẩn hoá mạnh, Jaccard và phép bao hàm đã học ở [[36]]. Bài này nhìn vào **chỗ dùng**: cùng một điểm giống nhau, xử lý khác nhau tuỳ tin cũ đến từ đâu.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/duplicate.js (rút gọn)
      const NGUONG_CHAN_CUNG_IP = 0.75;   // cùng IP: giống 75% trở lên -> chặn
      const NGUONG_DANH_DAU     = 0.85;   // khác IP: giống 85% trở lên -> đánh dấu
      const SO_TIN_COI_LA_CHIEN_DICH = 4; // >=4 tin na ná trong 24h -> nghi có tổ chức

      for (const r of rows) {
        // ...
        const cungIp = r.ip_address && ip && r.ip_address === ip;
        if (cungIp && diem >= NGUONG_CHAN_CUNG_IP) return { chan: true, /* ... */ };
        if (!cungIp && diem >= NGUONG_DANH_DAU) naNaKhacIp++;
      }
    ` },
    { k: 'ds', t: [
      '**Cùng mạng mà na ná:** gần như chắc là cố tình. Chặn, kèm lời dặn: “dùng mã tra cứu đã cấp, hoặc mô tả thêm tình tiết **mới** nếu có”. Lời dặn quan trọng vì “cùng mạng” trên 4G có thể là hai người khác nhau ([[80]]).',
      '**Khác mạng mà na ná:** có thể là cả xóm cùng báo một ổ gà. Không chặn. Phải giống **hơn** (0,85) mới đánh dấu, và từ 4 tin trở lên thì ghi chú “nghi gửi hàng loạt” cho cán bộ.',
      '“IP” ở đây là **bản băm HMAC** của mạng ([[76]]), không phải IP thô. So bằng nhau vẫn được, vì cùng mạng thì cùng bản băm.',
      'Hai giá trị rỗng **không** được coi là “cùng mạng”. Viết `a && b && a === b`, đừng viết `a === b`.',
      'Tin quá ngắn (dưới 20 ký tự sau chuẩn hoá) không xét: “xin hỏi thủ tục” của hai người khác nhau giống nhau là chuyện thường.',
      'Có trần tải: tối đa 300 tin trong 24 giờ, mỗi tin cắt 1000 ký tự. Một phép so không được nặng hơn chính việc nhận tin.',
      'Lỗi khi kiểm thì **bỏ qua, coi như không trùng**. Chú thích ghi thẳng: “Lỗi kiểm tra KHÔNG được chặn người dân gửi ý kiến”.'
    ] },
    { k: 'meo', t: 'Đây là “Fail-safe, không fail-open.” hiểu đúng nghĩa ([[72]], [[80]]): **an toàn cho người tố giác**. Lớp chống trùng hỏng thì lọt vài tin rác; chặn nhầm thì mất một tin báo thật. Hai cái giá đó không ngang nhau.' },

    { k: 'h', t: 'Gộp sự kiện: cùng một vụ, nhiều người báo' },
    { k: 'p', t: '`timSuKienTrung` cũng dùng `doTuongDong`, nhưng mục tiêu ngược lại: không chặn ai, mà **tìm** các tin của nhiều người đang tả cùng một vụ để cán bộ xem một lần.' },
    { k: 'bang', dau: ['', 'Chống trùng', 'Gộp sự kiện'], dong: [
      ['Mục tiêu', 'chặn hoặc đánh dấu tin né bộ lọc', 'nhóm các tin cùng một vụ thật'],
      ['So với', 'mọi tin 24 giờ qua', 'cùng địa bàn, cùng nhóm, trong 30 phút, chỉ tin còn mở'],
      ['Ngưỡng', '0,75 / 0,85', '0,30'],
      ['Hậu quả', 'có thể chặn', 'không bao giờ chặn']
    ] },
    { k: 'ds', t: [
      'Ngưỡng **thấp** vì hai người kể cùng một vụ cháy bằng lời của mình sẽ không giống nhau tới 0,75. Phần “thu hẹp” do bộ lọc địa bàn, nhóm, khung giờ làm.',
      'Chỉ gộp với tin **còn mở**. Chú thích giải thích: gộp vào tin đã xong là chôn tin mới theo vụ cũ, cán bộ thấy nhóm “đã xử lý” rồi bỏ qua.',
      'Thiếu địa bàn thì không gộp: không đủ căn cứ, và đó không phải lỗi.'
    ] },

    { k: 'h', t: 'Đột biến: tính mức thường' },
    { k: 'p', t: 'Ở [[72]] bạn đã thấy cách `dot-bien.js` chỉ ghi **một** cảnh báo mỗi địa bàn mỗi khung 30 phút. Phần còn lại là: **thế nào là đột biến?**' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/dot-bien.js (rút gọn)
      export const PHUT_CUA_SO = 30;
      export const NGAY_NEN = 7;
      export const TOI_THIEU = 5;
      export const HE_SO = 3;

      export const nguongTu = (mucThuong) => Math.max(TOI_THIEU, Math.ceil(mucThuong * HE_SO));

      // hienTai: số tin 30 phút qua.   truocDo: số tin 7 ngày, TRỪ 30 phút gần nhất
      if (Number(hienTai) < TOI_THIEU) return null;
      const mucThuong = Number(truocDo) / ((NGAY_NEN * 24 * 60) / PHUT_CUA_SO);
    ` },
    { k: 'ds', t: [
      '7 ngày có 7 × 24 × 60 / 30 = **336** khung 30 phút. Mức thường = số tin 7 ngày trước / 336.',
      'Nền **không** gồm 30 phút gần nhất. Gộp vào thì chính đợt tăng vọt kéo mức thường lên, tự che mình.',
      '`TOI_THIEU` chặn báo động giả ở nơi vắng: phường mỗi tuần một tin, nay có hai tin, chưa phải chuyện cần báo.',
      'Chưa tới mức tối thiểu thì **dừng sớm**, khỏi chạy câu đếm 7 ngày. Đa số tin đi qua đường rẻ này.',
      'Ví dụ: 168 tin trong 7 ngày → mức thường 0,5 → 3 × 0,5 = 1,5 → làm tròn lên 2 → ngưỡng là max(5, 2) = **5**.'
    ] },
    { k: 'canh', t: 'Bẫy khi viết bằng SQL: SQLite chia số nguyên cho số nguyên ra số nguyên (`7 / 2` là 3), MySQL ra `3.5000`. Viết `/ 336.0`, hoặc tránh chia hẳn: với `hien_tai` là số nguyên, `hien_tai >= CEIL(3 * truoc_do / 336)` tương đương `hien_tai * 336 >= 3 * truoc_do`. Phép nhân số nguyên không bao giờ làm tròn sai.' }
  ],
  lam: [
    { k: 'thu', id: '81t', loai: 'js',
      de: 'Viết `dauVan(b)` trả về một **chuỗi**: hai lần gửi cùng nghĩa ra cùng chuỗi, khác nghĩa ra chuỗi khác. Gồm, theo thứ tự cố định: ẩn danh (chỉ `isAnonymous === true` mới tính), `category`, `content`, danh tính `[fullName, phone]` (tin ẩn danh thì `null`), `wardId`, tệp `images` (không phải mảng thì `null`; là mảng thì **độ dài** cộng **20 phần tử đầu**). Trường thiếu coi như `null`. Bỏ qua mọi thứ khác: `maLanGui`, vé, mã Turnstile, phiếu, mã máy. Thứ tự khoá trong thân không được làm đổi kết quả; `b` là `null` cũng không được ném lỗi. Hàm thử `giong`, `kieu`, `giongTep` có sẵn. Máy chủ thật băm chuỗi này bằng HMAC; ở đây trả chuỗi là đủ.',
      mau: CO_SAN_81T + '\n' + ma`
        function dauVan(b) {
          return JSON.stringify(b);
        }
      `,
      giai: CO_SAN_81T + '\n' + GIAI_81T,
      giai_thich: 'Bản mẫu băm cả thân: mã Turnstile, vé, phiếu đổi mỗi lần thử nên lần gửi lại **nào** cũng thành “khác”, máy chủ trả 409 và người dân mất mã tra cứu. Nó còn mang họ tên của tin ẩn danh vào dấu vân, và phụ thuộc thứ tự khoá do trình duyệt đặt. Bản giải dựng một **mảng** theo thứ tự cố định, chỉ gồm thứ có nghĩa, và chặn độ dài phần tệp phải băm.',
      goi_y: ['`const b = body || {}` để `null` không làm hỏng hàm.', 'Dựng mảng: `[anDanh, b.category ?? null, b.content ?? null, anDanh ? null : [b.fullName ?? null, b.phone ?? null], b.wardId ?? null, tep(b.images)]` rồi `JSON.stringify`.', 'Tệp: `Array.isArray(ds) ? [ds.length, JSON.stringify(ds.slice(0, 20))] : null`.'],
      kiem: [
        { goi: 'kieu', vao: [A], ra: 'string' },
        { goi: 'giong', vao: [A, { ...A, turnstileToken: 'tt-bbb', veVao: 've-2', phieuMoForm: 'p-2', deviceId: M2 }], ra: true, bao: 'Vé, mã Turnstile, phiếu, mã máy đổi giữa hai lần thử: không thuộc dấu vân.' },
        { goi: 'giong', vao: [A, daoKhoa(A)], ra: true, bao: 'Thứ tự khoá trong thân không được làm đổi dấu vân.' },
        { goi: 'giong', vao: [A, { ...A, content: G + ' Xin cảm ơn.' }], ra: false, bao: 'Nội dung khác là đơn khác.' },
        { goi: 'giong', vao: [A, { ...A, isAnonymous: true }], ra: false, bao: 'Lần đầu có tên, lần sau ẩn danh: khác.' },
        { goi: 'giong', vao: [{ ...A, isAnonymous: true }, { ...A, isAnonymous: true, fullName: 'Ẩn danh', phone: '' }], ra: true, bao: 'Tin ẩn danh: danh tính không vào dấu vân.' },
        { goi: 'giong', vao: [A, { ...A, fullName: 'Nguyễn Văn Ân' }], ra: false, bao: 'Tin có tên: đổi danh tính là đơn khác.' },
        { goi: 'giong', vao: [{ ...A, isAnonymous: 'true' }, A], ra: true, bao: 'Chỉ true thật mới là ẩn danh.' },
        { goi: 'giong', vao: [A, { ...A, images: ['anh-1', 'anh-2', 'anh-3'] }], ra: false, bao: 'Thêm tệp là đơn khác.' },
        { goi: 'giong', vao: [A, { ...A, wardId: 8 }], ra: false },
        { goi: 'giong', vao: [boKhoa(A, 'wardId'), { ...A, wardId: null }], ra: true, bao: 'Thiếu trường coi như null.' },
        { goi: 'giongTep', vao: [30, 5], ra: false },
        { goi: 'giongTep', vao: [30, 25], ra: true, bao: 'Chỉ xét độ dài và 20 phần tử đầu.' },
        { goi: 'giongTep', vao: [200000, 150000], ra: true, bao: 'Mảng rất dài: chỉ băm phần đầu.' },
        { goi: 'giong', vao: [null, {}], ra: true, bao: 'Thân rỗng không được làm hỏng hàm.' }
      ] },
    { k: 'thu', id: '81t2', loai: 'js',
      de: 'Viết `xetTrung(moi, ganDay)`. `moi` là `{ noiDung, mang }` (mạng đã băm); `ganDay` là các tin 24 giờ qua cùng dạng. Hàm `chuanHoaManh`, `doTuongDong` có sẵn. Trả `{ chan, danhDau, ghiChu }`:\n\n1. Chuẩn hoá mạnh (cắt 1000 ký tự) dưới 20 ký tự: không xét.\n2. Với từng tin cũ có nội dung: điểm = 1 nếu chuẩn hoá ra y hệt, không thì `doTuongDong`. **Cùng mạng** (cả hai có mạng và bằng nhau) mà điểm ≥ 0,75: chặn ngay `{ chan: true, danhDau: false, ghiChu: \'\' }`. **Khác mạng** mà điểm ≥ 0,85: đếm một tin na ná.\n3. Từ 4 tin na ná: ghi chú `Nghi gửi hàng loạt: N ý kiến nội dung tương tự từ các thiết bị khác nhau trong 24 giờ`. Từ 1 tới 3: `Có N ý kiến nội dung tương tự trong 24 giờ (độ giống P%)`, với P là điểm cao nhất, làm tròn. Hai trường hợp này `danhDau: true`.\n4. Không có gì: `{ chan: false, danhDau: false, ghiChu: \'\' }`.',
      mau: CO_SAN_81T2 + '\n' + ma`
        function xetTrung(moi, ganDay) {
          for (const r of ganDay) {
            if (doTuongDong(moi.noiDung, r.noiDung) >= 0.75) return { chan: true, danhDau: false, ghiChu: '' };
          }
          return { chan: false, danhDau: false, ghiChu: '' };
        }
      `,
      giai: CO_SAN_81T2 + '\n' + GIAI_81T2,
      giai_thich: 'Bản mẫu dùng một ngưỡng cho mọi nguồn: năm người hàng xóm cùng báo một vụ thì người thứ hai trở đi bị chặn, đúng lúc tin đó cần nhất. Nó cũng không bỏ qua tin quá ngắn, và hỏng khi `ganDay` là `null`. Bản giải tách hai ngưỡng theo nguồn: cùng mạng thì chặn ở 0,75, khác mạng chỉ đánh dấu ở 0,85, và nhiều mạng cùng lúc thì báo cán bộ “nghi gửi hàng loạt”.',
      goi_y: ['Cùng mạng: `Boolean(r.mang && moi.mang && r.mang === moi.mang)`; hai chuỗi rỗng không phải cùng mạng.', 'Giữ `caoNhat` là điểm lớn nhất đã gặp, dùng cho `Math.round(caoNhat * 100)`.', '`ganDay` không phải mảng thì coi như `[]`; tin cũ rỗng thì `continue`.'],
      kiem: [
        { goi: 'xetTrung', vao: [TIN(T.dauCau, 'm1'), [TIN(G, 'm1')]], ra: CHAN, bao: 'Chỉ đổi dấu câu, hoa thường: cùng mạng thì chặn.' },
        { goi: 'xetTrung', vao: [TIN(T.chao, 'm1'), [TIN(G, 'm1')]], ra: CHAN, bao: 'Độn câu chào: phép bao hàm vẫn bắt.' },
        { goi: 'xetTrung', vao: [TIN(T.khac, 'm1'), [TIN(G, 'm1')]], ra: KHONG, bao: 'Hai vụ khác nhau.' },
        { goi: 'xetTrung', vao: [TIN(T.sua3, 'm1'), [TIN(G, 'm1')]], ra: CHAN, bao: 'Giống khoảng 0,77: cùng mạng thì đủ để chặn.' },
        { goi: 'xetTrung', vao: [TIN(T.sua3, 'm2'), [TIN(G, 'm1')]], ra: KHONG, bao: 'Giống khoảng 0,77 mà khác mạng: chưa tới 0,85, không đánh dấu.' },
        { goi: 'xetTrung', vao: [TIN(T.sua1, 'm2'), [TIN(G, 'm1')]], ra: { chan: false, danhDau: true, ghiChu: 'Có 1 ý kiến nội dung tương tự trong 24 giờ (độ giống 93%)' }, bao: 'Khác mạng: không chặn, chỉ đánh dấu.' },
        { goi: 'xetTrung', vao: [TIN(G, 'm9'), [TIN(G, 'm1'), TIN(T.dauCau, 'm2'), TIN(T.chao, 'm3'), TIN(T.sua4, 'm4')]], ra: { chan: false, danhDau: true, ghiChu: 'Nghi gửi hàng loạt: 4 ý kiến nội dung tương tự từ các thiết bị khác nhau trong 24 giờ' } },
        { goi: 'xetTrung', vao: [TIN(T.sua1, 'm1'), [TIN(G, 'm2'), TIN(G, 'm1')]], ra: CHAN, bao: 'Tin cùng mạng nằm sau vẫn phải bị xét.' },
        { goi: 'xetTrung', vao: [TIN('Xin hỏi thủ tục!', 'm1'), [TIN('Xin hỏi thủ tục!', 'm1')]], ra: KHONG, bao: 'Tin quá ngắn: không xét.' },
        { goi: 'xetTrung', vao: [TIN(G, ''), [TIN(G, '')]], ra: { chan: false, danhDau: true, ghiChu: 'Có 1 ý kiến nội dung tương tự trong 24 giờ (độ giống 100%)' }, bao: 'Hai mạng rỗng không phải cùng mạng.' },
        { goi: 'xetTrung', vao: [TIN(G, 'm1'), null], ra: KHONG },
        { goi: 'xetTrung', vao: [TIN(G, 'm1'), [TIN('', 'm1'), { mang: 'm1' }]], ra: KHONG, bao: 'Tin cũ rỗng thì bỏ qua.' }
      ] },
    { k: 'tu-luan', id: '81v', de: 'Lần đầu bà con gửi **có tên**. Mạng đứt. Trình duyệt gửi lại cùng mã lần gửi, nhưng lần này bà con đã đổi ý, tích “ẩn danh”. Máy chủ trả 409 `LAN_GUI_KHAC` và không trả mã tra cứu cũ. Vì sao không trả 200 kèm mã cũ? Vì sao cũng không lặng lẽ lưu thêm một đơn ẩn danh mới? Lời báo lỗi nên nói gì với một người có thể **chưa** cầm mã tra cứu của lần đầu? (6–10 dòng.)',
      goi_y: 'Trả 200 kèm mã cũ là báo “đã nhận” cho một thứ khác với cái đã lưu: bà con tưởng tin của mình ẩn danh, thật ra tin nằm trong hệ thống **có tên**. Đó là sai lệch đúng ở chỗ nguy hiểm nhất, vì người ta có thể nói hay làm gì đó dựa trên niềm tin ẩn danh. Lưu thêm một đơn ẩn danh thì có hai đơn cùng nội dung, cùng giờ, một có tên, một không: ai đặt cạnh nhau là gán được tên cho tin ẩn danh (mối đe doạ 2), mà tin có tên vẫn nằm đó. Lời báo: nói rõ ý kiến trước **đã được nhận**; không bảo “dùng mã tra cứu” suông vì họ có thể đã mất câu trả lời lần đầu; chỉ đường gọi trực ban; việc khẩn cấp gọi 113. Muốn bỏ danh tính khỏi tin đã gửi là việc của quy trình xoá danh tính ([[83]]), không phải của nút gửi lại.' }
  ],
  kiem: [
    { id: '81a', hoi: 'Trình duyệt gửi lại cùng mã lần gửi, cùng dấu vân; lần đầu đã lưu xong. Máy chủ trả gì?', chon: ['409 vì trùng', '429 “bà con vừa gửi rồi”', '200 với đúng mã tra cứu và đúng PIN đã cấp', '201 với mã tra cứu mới'], dung: 2, giai: 'Gửi lại cùng một lần không tạo gì mới: trả lại đúng đơn đã lưu, kèm `daNhanTruoc: true`. Người dân không mất mã tra cứu, không mất PIN.' },
    { id: '81b', hoi: 'Vì sao dấu vân lần gửi **không** gồm mã Turnstile, vé vào cổng, phiếu mở form?', chon: ['Những thứ đó đổi giữa hai lần thử; đưa vào thì lần gửi lại nào cũng thành “khác”', 'Vì chúng là bí mật', 'Vì chúng quá dài để băm', 'Vì trình duyệt không gửi chúng'], dung: 0, giai: 'Dấu vân chỉ gồm những thứ **có nghĩa** với đơn. Vé và mã xác minh là chuyện của từng lần thử, lần nào cũng mới.' },
    { id: '81c', hoi: 'Gửi lại trả đúng PIN đã cấp lần đầu. PIN đó lấy từ đâu?', chon: ['Đọc từ CSDL', 'Giải mã bản băm scrypt', 'Lưu trong cookie', 'Tính lại từ mã lần gửi bằng HMAC có pepper; không lưu PIN thô, không UPDATE gì'], dung: 3, giai: 'Bản băm chậm không đảo ngược được. Với đơn có mã lần gửi, PIN là `HMAC(pepper, "lan-gui-pin:" + mã)` lấy 6 số: cùng mã luôn ra cùng PIN. Không đoán được vì mã là UUID 122 bit, pepper là bí mật máy chủ.' },
    { id: '81d', hoi: 'Một tin giống tin cũ khoảng 0,8. Nếu tin cũ cùng mạng thì sao, khác mạng thì sao?', chon: ['Cả hai đều chặn', 'Cùng mạng: chặn (từ 0,75). Khác mạng: không chặn, không đánh dấu (cần 0,85)', 'Cùng mạng: đánh dấu. Khác mạng: chặn', 'Cả hai đều chỉ đánh dấu'], dung: 1, giai: 'Ngưỡng theo nguồn. Cùng mạng mà na ná là gần như chắc cố tình. Khác mạng thì có thể là người khác thật, phải giống hơn nữa mới đánh dấu, và không bao giờ chặn.' },
    { id: '81e', hoi: 'Vì sao tin na ná từ nhiều mạng khác nhau chỉ được đánh dấu mà không bị chặn?', chon: ['Vì khó so', 'Có thể là nhiều người dân thật cùng phản ánh một vụ; chặn nhầm là mất đúng tin cần nhất', 'Vì mạng đã băm nên không so được', 'Vì luật cấm chặn'], dung: 1, giai: 'Cả xóm cùng báo một ổ gà, một vụ cháy là chuyện thật. Đánh dấu “nghi gửi hàng loạt” để cán bộ tự xét.' },
    { id: '81f', hoi: 'Gộp sự kiện dùng ngưỡng 0,30, thấp hơn nhiều ngưỡng chống trùng. Vì sao không gộp nhầm lung tung?', chon: ['Vì 0,30 là ngưỡng chuẩn quốc tế', 'Vì cán bộ duyệt từng nhóm trước', 'Vì gộp xong có thể tách', 'Phạm vi đã hẹp: cùng địa bàn, cùng nhóm, trong 30 phút, chỉ tin còn mở'], dung: 3, giai: 'Bộ lọc phạm vi làm phần lớn việc. Ngưỡng thấp vì hai người kể cùng một vụ bằng lời của mình sẽ không giống nhau tới 0,75.' },
    { id: '81g', hoi: 'Ngưỡng đột biến là max(5, làm tròn lên 3 × mức thường). Một phường có 168 tin trong 7 ngày trước. Ngưỡng là bao nhiêu?', chon: ['2', '1,5', '5', '0,5'], dung: 2, giai: 'Mức thường 168 / 336 = 0,5; nhân 3 là 1,5; làm tròn lên 2; lấy lớn hơn giữa 5 và 2 là 5. `TOI_THIEU` chặn báo động giả ở nơi vắng.' },
    { id: '81h', hoi: 'Bước kiểm trùng gần đúng gặp lỗi CSDL. Hàm làm gì?', chon: ['Bỏ qua, coi như không trùng; ý kiến vẫn được nhận', 'Trả 500', 'Chặn tin cho chắc', 'Thử lại tới khi được'], dung: 0, giai: 'Lớp chống trùng hỏng thì lọt vài tin rác; chặn nhầm thì mất một tin báo thật. An toàn ở đây là an toàn cho người tố giác.' }
  ],
  them: [
    { k: 'thu', id: '81u', loai: 'sql', cao: true,
      de: 'Bảng `tin(id, ward_id, phut_truoc)`: mỗi dòng là một tin, `phut_truoc` là tin đến cách đây bao nhiêu phút. Liệt kê các địa bàn **đang đột biến**, mỗi dòng `ward_id, hien_tai, truoc_do`, theo `ward_id` tăng dần:\n\n- `hien_tai`: số tin có `phut_truoc < 30`.\n- `truoc_do`: số tin có `30 <= phut_truoc < 10080` (7 ngày, trừ 30 phút gần nhất).\n- Đột biến khi `hien_tai >= 5` **và** `hien_tai >=` làm tròn lên của `3 × truoc_do / 336`.\n\nCẩn thận: SQLite chia số nguyên cho số nguyên ra số nguyên.',
      nap: NAP_81U,
      mau: ma`
        SELECT ward_id, COUNT(*) AS hien_tai
        FROM tin
        WHERE phut_truoc <= 30
        GROUP BY ward_id
        HAVING COUNT(*) >= 5
        ORDER BY ward_id;
      `,
      giai: ma`
        SELECT ward_id, hien_tai, truoc_do
        FROM (
          SELECT ward_id,
                 SUM(CASE WHEN phut_truoc < 30 THEN 1 ELSE 0 END) AS hien_tai,
                 SUM(CASE WHEN phut_truoc >= 30 AND phut_truoc < 10080 THEN 1 ELSE 0 END) AS truoc_do
          FROM tin
          GROUP BY ward_id
        ) d
        WHERE hien_tai >= 5
          AND hien_tai * 336 >= 3 * truoc_do
        ORDER BY ward_id;
      `,
      giai_thich: 'Bản mẫu lấy cả mốc đúng 30 phút vào “hiện tại” và chỉ so với con số cố định 5: phường đông vốn mỗi 30 phút có 4 tin thì lúc nào cũng “đột biến”, còn tin cũ hơn 7 ngày thì không ai lọc. Bản giải đếm hai cửa sổ trong một lượt bằng `SUM(CASE …)` và so bằng phép nhân số nguyên, nên không dính bẫy chia nguyên của SQLite hay sai số làm tròn. Viết `CEIL(3 * truoc_do / 336.0)` cũng đúng.',
      goi_y: ['Đếm có điều kiện: `SUM(CASE WHEN phut_truoc < 30 THEN 1 ELSE 0 END) AS hien_tai`.', 'Bọc truy vấn đếm làm bảng con rồi lọc ở ngoài, hoặc dùng `HAVING`.', 'Vì `hien_tai` là số nguyên: `hien_tai >= CEIL(3 * truoc_do / 336.0)` tương đương `hien_tai * 336 >= 3 * truoc_do`.'],
      kiem: [
        { ra: [[2, 5, 70], [4, 12, 1344], [7, 6, 336], [8, 10, 1100], [9, 5, 0]], ten: 'Năm địa bàn đột biến' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'IETF: The Idempotency-Key HTTP Header Field (bản nháp)', url: 'https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/', loai: 'doc' },
      { ten: 'Wikipedia: MinHash (so tin na ná khi có hàng triệu tin)', url: 'https://en.wikipedia.org/wiki/MinHash', loai: 'doc' },
      { ten: 'MDN: Idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent', loai: 'doc' },
      { ten: 'YouTube: idempotency key explained (tìm kiếm)', url: 'https://www.youtube.com/results?search_query=idempotency+key+explained', loai: 'video' }
    ] }
  ]
};
