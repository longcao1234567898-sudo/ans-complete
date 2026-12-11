'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 36,
  muc_tieu: [
    'Chuẩn hoá mạnh rồi so: bắt tin trùng dù bị đổi dấu câu, hoa thường, dấu tiếng Việt',
    'Tính độ giống nhau Jaccard và phép bao hàm; đặt ngưỡng từ số đo thật, khác nhau theo mục đích',
    'Hiểu bộ lọc gõ bừa chấm điểm cộng dồn và luật ghép vần tiếng Việt',
    'Khớp từ khoá theo trọn tiếng và theo dấu, không theo chuỗi con; cân hai loại sai: chặn nhầm và bỏ lọt'
  ],
  hoc: [
    { k: 'p', t: 'Mỗi tin gửi tới, máy chủ hỏi ba câu: tin này có **trùng** tin vừa gửi không? Có phải **gõ bừa** cho đủ số chữ không? Tin nói về **chuyện gì**, khẩn tới đâu? Dự án trả lời cả ba bằng thuật toán tự viết, không gọi dịch vụ AI nào. Chú thích trong `server/src/lib/duplicate.js` ghi rõ: “quy tắc tự đặt, giải thích được”. Giải thích được nghĩa là khi một tin bị chặn, cán bộ và người dân biết **vì sao**, và lập trình viên sửa được đúng chỗ sai.' },
    { k: 'luat', t: '“Thà bỏ lọt còn hơn chặn nhầm. Chặn nhầm một tố giác thật thì hậu quả nặng hơn nhiều so với việc cán bộ phải xoá một ý kiến rác.” (chú thích đầu `server/src/lib/noi-dung-nham.js`). Mọi ngưỡng hôm nay đều đặt theo tinh thần này.' },

    { k: 'h', t: 'Trùng lặp, lớp A: chuẩn hoá mạnh' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/duplicate.js
      export function chuanHoaManh(text) {
        return boDau(String(text || ''))
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')   // bỏ mọi dấu câu, ký hiệu, emoji
          .replace(/\s+/g, ' ')            // gộp khoảng trắng
          .trim();
      }
    ` },
    { k: 'p', t: 'Băm SHA-256 nội dung chỉ bắt được bản **giống hệt từng byte**. Thêm một dấu chấm, đổi một chữ hoa là ra bản băm khác hẳn. Chú thích nói thẳng động cơ: “người trong cuộc mâu thuẫn có động cơ thật để làm việc này, không phải phá phách vu vơ”. Chuẩn hoá mạnh ép mọi biến thể “trang trí” về một chuỗi: `Đường X có ổ gà!` và `duong x co o ga` thành cùng một thứ ([[28]] đã học cách bỏ dấu). Mất thông tin, nhưng ở đây mất là mục đích.' },

    { k: 'h', t: 'Trùng lặp, lớp B: độ giống nhau Jaccard' },
    { k: 'p', t: 'Chèn thêm vài chữ thì chuẩn hoá mạnh hết tác dụng. Lớp B so **tập từ** của hai tin (chỉ lấy từ dài từ 2 chữ cái, bỏ bớt nhiễu):' },
    { k: 'ma', ngon: 'js', t: ma`
      // độ giống = số từ chung / số từ của cả hai gộp lại
      A = { duong, le, loi, co, ga, rat, to }            // 7 từ
      B = { duong, le, loi, co, ga, rat, sau, lam }      // 8 từ
      chung = 6 (duong, le, loi, co, ga, rat)
      hop   = 7 + 8 - 6 = 9
      jaccard = 6 / 9 ≈ 0,67
    ` },
    { k: 'ds', t: [
      'Jaccard bằng 1 khi hai tập từ trùng nhau hoàn toàn, bằng 0 khi không chung từ nào. Không quan tâm thứ tự từ: đảo câu vẫn bị bắt.',
      'Dùng `Set` ([[31]]): `chung` đếm bằng một vòng `for (const w of A) if (B.has(w)) chung++`. Không cần sửa CSDL, so ngay trong bộ nhớ với các tin gần đây (có giới hạn số dòng lấy ra).',
      '**Phép bao hàm** bịt mánh “độn chữ”: thêm một câu chào dài (“Kính gửi quý cơ quan, tôi xin phản ánh…”) làm `hop` phình ra và Jaccard tụt xuống. Nên nếu gần như **toàn bộ** từ của tin ngắn hơn nằm trong tin dài hơn (`chung / nho`), vẫn tính là trùng. Chỉ áp dụng khi tin ngắn hơn đủ dài (lúc viết bài là từ 10 từ), để không bắt nhầm hai câu ngắn chung chung kiểu “xin hỏi thủ tục”.'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      const nho = Math.min(A.size, B.size);
      if (nho >= 10) {
        const baoHam = chung / nho;
        if (baoHam >= 0.9) return Math.max(jaccard, baoHam);
      }
      return jaccard;
    ` },

    { k: 'h', t: 'Ngưỡng: lấy từ số đo, và khác nhau theo mục đích' },
    { k: 'p', t: 'Chọn 0,75 hay 0,8 không phải chuyện cảm tính. Chú thích của ngưỡng chặn ghi số đo thử nghiệm thật: hai tin **thật** khác nhau cùng chủ đề giống nhau cao nhất 0,67; các mánh né tránh giống nhau thấp nhất 0,79. Ngưỡng đặt **ở giữa** hai con số đó: chặn được mánh né mà không chặn hai người dân thật. Cùng một hàm `doTuongDong` được dùng cho ba việc với ba bộ tham số:' },
    { k: 'bang', dau: ['Việc', 'So với', 'Khi vượt ngưỡng', 'Vì sao'],
      dong: [
        ['Chống gửi lại để né, cùng nguồn', 'Tin 24 giờ qua, cùng địa chỉ mạng', '**Chặn**, kèm câu dặn dùng mã tra cứu cũ hoặc mô tả tình tiết mới', 'Cùng nguồn mà gửi na ná: gần như chắc là cố tình'],
        ['Phát hiện gửi hàng loạt, khác nguồn', 'Tin 24 giờ qua, khác địa chỉ mạng', 'Chỉ **đánh dấu** cho cán bộ; nhiều tin na ná từ nhiều nguồn thì ghi “nghi gửi hàng loạt”', 'Có thể là cả xóm cùng báo một ổ gà thật'],
        ['Gộp sự kiện', 'Tin còn mở, **cùng địa bàn, cùng nhóm, 30 phút**', 'Gộp vào một nhóm sự kiện để cán bộ xem một lần', 'Năm người kể cùng một vụ cháy bằng năm lời văn: giống nhau ít, nên ngưỡng thấp hơn nhiều, bù bằng bộ lọc chặt về nơi và lúc']
      ] },
    { k: 'p', t: 'Con số cụ thể tự xem: `grep -n "NGUONG\\|SO_TIN\\|PHUT_GOM" server/src/lib/duplicate.js`. Bài học không nằm ở con số mà ở cách nghĩ: **mục đích khác thì tham số khác**, và tham số nào cũng phải ghi lại nó được chọn từ đâu.' },
    { k: 'canh', t: '**Khi chính bộ lọc gặp lỗi thì sao?** Cả hai hàm trong `duplicate.js` đều bọc `try/catch`, và khối `catch` ghi cảnh báo vào nhật ký rồi **cho tin qua**: “Lỗi kiểm tra KHÔNG được chặn người dân gửi ý kiến”. Nghe ngược với bài [[33]] (đừng nuốt lỗi) và luật fail-safe? Không ngược. “An toàn” là an toàn cho **tài sản cần bảo vệ**: ở đây là kênh để người dân báo tin. Bộ lọc trùng chỉ là lớp phụ; các lớp giới hạn tần suất và chống người máy vẫn đứng nguyên. Lỗi vẫn được **ghi lại** để người vận hành biết, và quyết định được **viết ra** ngay tại chỗ: đó là khác biệt giữa một lựa chọn và một sơ suất.' },

    { k: 'h', t: 'Gõ bừa: chấm điểm cộng dồn' },
    { k: 'p', t: 'Ô nội dung bắt một độ dài tối thiểu, và người muốn nghịch chỉ cần gõ bừa cho đủ. `kiemTraNoiDungNham` không quyết định bằng một luật, mà soi **nhiều dấu hiệu**, mỗi dấu hiệu cộng một số điểm, đủ ngưỡng mới chặn:' },
    { k: 'bang', dau: ['Dấu hiệu', 'Ví dụ bị bắt', 'Điểm (lúc viết bài)'],
      dong: [
        ['Một chữ cái lặp từ 4 lần liền', '`aaaaaa`', '40'],
        ['Rê tay trên một hàng phím (5 phím liền)', '`asdfgh`', '40'],
        ['Rất ít từ khác nhau', '`test test test test`', '35 hoặc 60'],
        ['Một cụm từ lặp **liền nhau** chiếm nửa tin', '`không có gì không có gì không có gì`', '60'],
        ['Tỉ lệ nguyên âm quá thấp', 'toàn phụ âm', '35'],
        ['Không có từ tiếng Việt thông dụng nào', 'chuỗi không nghĩa dài', '30'],
        ['Nhiều “tiếng” không đọc được theo luật ghép vần', '`bdjiwma`', '20 hoặc 40']
      ] },
    { k: 'ds', t: [
      'Ngưỡng chặn (lúc viết bài là 60) cần **ít nhất hai dấu hiệu mạnh**. Chú thích giải thích: một dấu hiệu lẻ có thể là oan (bà con viết tắt, viết hoa hết, ghi nhiều số biển xe). Tự xem toàn bộ: `grep -n "diem +=" server/src/lib/noi-dung-nham.js`.',
      'Kết quả trả về cả `diem` và `chiTiet` (danh sách dấu hiệu đã bắt): để ghi lại và **chỉnh ngưỡng sau** bằng số liệu, không đoán.',
      'Bị chặn thì người dân nhận **câu nhắc theo đúng dấu hiệu** (“Nội dung giống như gõ bừa trên bàn phím. Bà con vui lòng mô tả sự việc bằng lời.”), không phải một câu chung. Chú thích kể lý do: câu chung khiến bà con “không biết mình sai ở đâu để sửa, dễ bỏ cuộc không gửi nữa”.'
    ] },
    { k: 'du-an', t: 'Đọc kỹ chú thích từng dấu hiệu, bạn thấy **mỗi luật là một lần chặn nhầm đã sửa**. Dãy phím số `1234567890` từng nằm trong danh sách “rê tay”, rồi bị bỏ: số điện thoại, số tài khoản của kẻ lừa đảo trong tin tố giác hay có 5 số liền nhau. Luật “cụm từ lặp” từng đếm lặp **ở bất kỳ đâu**, và chặn nhầm đúng những tin tố giác chi tiết nhất (kể kỹ thì nhắc lại “đối tượng”, “xe máy”, “màu đen” nhiều lần); nay chỉ đếm lặp **liền nhau**. Chữ viết tắt viết hoa như `UBND`, `TPHCM`, `CSGT` từng bị coi là “không đọc được”; nay được miễn. Bộ lọc tốt không được viết một lần, mà được **sửa dần theo từng ca oan có thật**.' },

    { k: 'h', t: 'Luật ghép vần: dấu hiệu bắt được cả chuỗi ngắn' },
    { k: 'p', t: 'Một tiếng Việt có dạng [phụ âm đầu] + [nguyên âm] + [phụ âm cuối], với danh sách phụ âm đầu và phụ âm cuối cố định. Hàm `tiengDocDuoc` bóc thử phụ âm đầu (thử cụm dài trước: `ngh` trước `ng` trước `n`), bóc phụ âm cuối, rồi đòi phần còn lại là 1 tới 3 nguyên âm:' },
    { k: 'ma', ngon: 'js', t: ma`
      'truong'   ->  tr | uo | ng     đọc được
      'nghieng'  ->  ngh | ie | ng    đọc được
      'quyen'    ->  qu | ye | n      đọc được
      'bdjiwma'  ->  b | djiwma       phần giữa không phải nguyên âm: không đọc được
    ` },
    { k: 'p', t: 'Đây là dấu hiệu duy nhất bắt được một chuỗi gõ bừa **ngắn**, vì các dấu hiệu khác cần văn bản đủ dài. Nó vẫn chỉ tính **tỉ lệ** tiếng đọc được trên cả tin, nên vài từ tiếng Anh, tên riêng nước ngoài hay một tiếng lạ không làm tin bị chặn. Bài thực hành thứ hai viết lại hàm này.' },

    { k: 'h', t: 'Khớp từ khoá: theo trọn tiếng và theo dấu' },
    { k: 'p', t: 'Bộ phân loại nhóm việc và mức khẩn ([[29]]) dựa trên danh sách từ khoá. Bản cũ so **chuỗi con** trên chữ đã bỏ dấu. Chú thích đầu `server/src/lib/khop-tu-khoa.js` ghi lại những câu hoàn toàn bình thường bị xếp sai khi đo:' },
    { k: 'bang', dau: ['Người dân viết', 'Bỏ dấu, tìm chuỗi con thấy', 'Bị xếp thành'],
      dong: [
        ['Tôi xin **bổ sung** thông tin', '`sung` (súng)', 'Tố giác vũ khí, khẩn cấp'],
        ['Tôi **đã gặp** cán bộ', '`da ga` (đá gà)', 'Tố giác cờ bạc'],
        ['đèn đường bị **tắt đèn**', '`tat den`', 'Tín dụng đen'],
        ['xin **mẫu** đơn, xe **màu** đỏ', '`mau` (máu)', 'Khẩn cấp']
      ] },
    { k: 'p', t: 'Mức khẩn được lưu khi nhận tin và quyết định **thứ tự hàng chờ** của cán bộ. Khớp nhầm không chỉ là nhãn sai: nó đẩy tin thường lên trên tin khẩn thật. Cách khớp mới:' },
    { k: 'so', t: [
      '**Tách thành từng tiếng**, bỏ dấu câu. Từ khoá phải khớp **trọn các tiếng liền nhau**: `da ga` không còn khớp `đã gặp` (vì `gap` khác `ga`).',
      '**Từ khoá viết không dấu** (`trom cap`) khớp mọi cách đánh dấu: “trộm cắp”, “TRỘM CẮP”, “trom cap”.',
      '**Từ khoá viết có dấu** (`đá gà`): tiếng có dấu phải **đúng dấu**. Tiếng không dấu chỉ được coi là “gõ thiếu dấu” khi **cả tin** gõ không dấu (bà con không bật bộ gõ). Tin đã gõ có dấu (lúc viết bài: từ 30% số tiếng mang dấu) thì một tiếng không dấu là chữ thật: “da gà” là da gà.',
      '**Dấu `!` đầu từ khoá** (`!súng`, `!máu`): **chỉ** khớp tiếng gõ đúng dấu, kể cả trong tin không dấu. Dành cho từ mà bản không dấu là một từ thông dụng khác (“bổ sung”, “mẫu”, “màu”).',
      '**Dấu thanh đặt ở đâu cũng được**: “hoà” và “hòa”, “thuý” và “thúy” được coi như nhau, bằng cách tách dấu thanh ra và dồn về cuối tiếng trước khi so ([[28]]).'
    ] },
    { k: 'ma', ngon: 'js', t: ma`
      // Ý của chuanTieng trong khop-tu-khoa.js. Mã thật viết thẳng năm ký tự dấu thanh trong
      // ngoặc vuông; ở đây viết bằng mã \u cho dễ đọc: huyền, sắc, ngã, hỏi, nặng.
      const DAU_THANH = /[̣̀́̃̉]/g;

      function chuanTieng(tieng) {
        const d = tieng.normalize('NFD');                       // tách chữ và dấu
        const thanh = (d.match(DAU_THANH) || []).join('');      // nhặt dấu thanh ra
        return d.replace(DAU_THANH, '') + thanh;                // dồn về cuối
      }
      // 'hoà' và 'hòa' -> cùng một chuỗi. Dấu mũ, móc, trăng (â ơ ư ă ê ô) là một phần của chữ, giữ nguyên chỗ.
    ` },
    { k: 'meo', t: 'Văn bản được **chuẩn bị một lần** (tách tiếng, lập chỉ mục vị trí của từng tiếng trong một `Map`), rồi khớp bao nhiêu từ khoá cũng được: từ khoá chỉ tra những vị trí có tiếng đầu khớp, không quét lại cả tin. Từ khoá cũng được chuẩn hoá một lần và nhớ lại ([[30]], bộ nhớ tạm). Hàng trăm từ khoá cho mỗi tin vẫn nhanh.' }
  ],
  lam: [
    { k: 'thu', id: '36t', loai: 'js',
      de: 'Hàm `boDau` có sẵn. Viết `chuanHoaManh(text)`, `tapTu(text)` (tập các từ dài từ 2 chữ, sau chuẩn hoá mạnh) và `doTuongDong(a, b)` (Jaccard, cộng phép bao hàm: khi tin ít từ hơn có từ 10 từ trở lên và `chung / nho >= 0.9` thì lấy số lớn hơn). Rồi in **đúng năm dòng**:\n\n1. `duong le loi co o ga rat to xe may hay nga`: chuẩn hoá mạnh của `a`.\n2. `true`: chuẩn hoá mạnh của `a` và `b` có bằng nhau không.\n3. `0.73`: Jaccard **thuần** giữa `a` và `c`, `toFixed(2)`.\n4. `1.00`: `doTuongDong(a, c)`, `toFixed(2)`.\n5. `Chặn`: `doTuongDong(a, c) >= 0.75` thì in `Chặn`, không thì `Cho qua`.',
      mau: ma`
        const boDau = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

        const a = 'Đường Lê Lợi có ổ gà rất to, xe máy hay ngã.';
        const b = 'Duong le loi co o ga rat to!!! Xe may hay nga';
        const c = 'Kính gửi quý cơ quan. Đường Lê Lợi có ổ gà rất to, xe máy hay ngã.';

        function chuanHoaManh(text) {
          return text.toLowerCase();
        }

        console.log(chuanHoaManh(a));
        console.log(chuanHoaManh(a) === chuanHoaManh(b));
      `,
      giai: ma`
        const boDau = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

        const a = 'Đường Lê Lợi có ổ gà rất to, xe máy hay ngã.';
        const b = 'Duong le loi co o ga rat to!!! Xe may hay nga';
        const c = 'Kính gửi quý cơ quan. Đường Lê Lợi có ổ gà rất to, xe máy hay ngã.';

        function chuanHoaManh(text) {
          return boDau(String(text || '')).toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        const tapTu = (text) => new Set(chuanHoaManh(text).split(' ').filter((w) => w.length >= 2));

        function demChung(A, B) {
          let chung = 0;
          for (const w of A) if (B.has(w)) chung++;
          return chung;
        }

        function jaccard(x, y) {
          const A = tapTu(x), B = tapTu(y);
          if (A.size === 0 || B.size === 0) return 0;
          const chung = demChung(A, B);
          return chung / (A.size + B.size - chung);
        }

        function doTuongDong(x, y) {
          const A = tapTu(x), B = tapTu(y);
          if (A.size === 0 || B.size === 0) return 0;
          const chung = demChung(A, B);
          const j = chung / (A.size + B.size - chung);
          const nho = Math.min(A.size, B.size);
          if (nho >= 10 && chung / nho >= 0.9) return Math.max(j, chung / nho);
          return j;
        }

        console.log(chuanHoaManh(a));
        console.log(chuanHoaManh(a) === chuanHoaManh(b));
        console.log(jaccard(a, c).toFixed(2));
        console.log(doTuongDong(a, c).toFixed(2));
        console.log(doTuongDong(a, c) >= 0.75 ? 'Chặn' : 'Cho qua');
      `,
      giai_thich: 'Tin `c` chỉ là tin `a` có thêm một câu chào ở đầu. Jaccard thuần cho 11 từ chung trên 15 từ gộp lại, khoảng 0,73: **dưới** ngưỡng 0,75, nên chỉ cần độn một câu chào là lọt. Phép bao hàm nhìn từ phía tin ngắn: cả 11 từ của `a` đều nằm trong `c`, tỉ lệ 1,00, nên bị bắt. Để ý `o` (ổ) bị bỏ khỏi tập từ vì chỉ có một chữ cái.',
      goi_y: ['Chuẩn hoá: `boDau(...)`, `.toLowerCase()`, `.replace(/[^a-z0-9\\s]/g, \' \')`, `.replace(/\\s+/g, \' \')`, `.trim()`.', '`tapTu`: `new Set(chuanHoaManh(text).split(\' \').filter((w) => w.length >= 2))`.', 'Jaccard: `chung / (A.size + B.size - chung)`; bao hàm: `chung / Math.min(A.size, B.size)`.'],
      kiem: [{ log: 'duong le loi co o ga rat to xe may hay nga' }, { log: 'true' }, { log: '0.73' }, { log: '1.00' }, { log: 'Chặn' }, { log_so: 5 }, { ma_co: 'new Set' }, { khong_loi: true }] },
    { k: 'thu', id: '36t2', loai: 'js',
      de: 'Viết `tiengDocDuoc(tieng)` theo luật ghép vần của dự án (tham số là một tiếng **đã bỏ dấu, chữ thường**):\n\n1. Không phải toàn chữ `a` tới `z` (rỗng, có số, có ký tự khác) → `true` (bỏ qua, không xét).\n2. Bóc phụ âm đầu: thử lần lượt theo thứ tự trong mảng `PHU_AM_DAU` có sẵn, gặp cái đầu tiên khớp ở đầu tiếng thì cắt nó đi và dừng.\n3. Bóc phụ âm cuối: thử theo thứ tự trong `PHU_AM_CUOI`, chỉ khi phần còn lại dài hơn 1 chữ; gặp cái đầu tiên khớp ở cuối thì cắt đi và dừng.\n4. Phần còn lại phải là 1 tới 3 chữ trong `aeiouy`.\n\nRồi viết `tyLeDocDuoc(vanBan)`: bỏ dấu, chữ thường, tách theo mọi ký tự không phải `a-z0-9`, chỉ giữ các cụm **toàn chữ cái**, trả về tỉ lệ cụm đọc được. Không có cụm nào thì trả `1`.',
      mau: ma`
        const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const PHU_AM_DAU = ['ngh', 'ng', 'nh', 'ch', 'gh', 'gi', 'kh', 'ph', 'qu', 'th', 'tr',
          'b', 'c', 'd', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x'];
        const PHU_AM_CUOI = ['ng', 'nh', 'ch', 'c', 'm', 'n', 'p', 't'];

        function tiengDocDuoc(tieng) {
          return /^[a-z]+$/.test(tieng);
        }

        function tyLeDocDuoc(vanBan) {
          return 1;
        }

        console.log(tiengDocDuoc('bdjiwma'));
      `,
      giai: ma`
        const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const PHU_AM_DAU = ['ngh', 'ng', 'nh', 'ch', 'gh', 'gi', 'kh', 'ph', 'qu', 'th', 'tr',
          'b', 'c', 'd', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x'];
        const PHU_AM_CUOI = ['ng', 'nh', 'ch', 'c', 'm', 'n', 'p', 't'];

        function tiengDocDuoc(tieng) {
          let s = tieng;
          if (!s || !/^[a-z]+$/.test(s)) return true;
          for (const pa of PHU_AM_DAU) {
            if (s.startsWith(pa)) { s = s.slice(pa.length); break; }
          }
          for (const pc of PHU_AM_CUOI) {
            if (s.length > 1 && s.endsWith(pc)) { s = s.slice(0, -pc.length); break; }
          }
          return /^[aeiouy]{1,3}$/.test(s);
        }

        function tyLeDocDuoc(vanBan) {
          const cum = boDau(vanBan).split(/[^a-z0-9]+/).filter((w) => /^[a-z]+$/.test(w));
          if (cum.length === 0) return 1;
          return cum.filter(tiengDocDuoc).length / cum.length;
        }

        console.log(tiengDocDuoc('bdjiwma'));
      `,
      giai_thich: 'Thứ tự trong `PHU_AM_DAU` là cả bí quyết: `ngh` phải đứng trước `ng`, `ng` trước `n`, nếu không “nghieng” bị bóc mỗi chữ `n` và còn lại “ghieng”. Không có `q` đứng một mình (tiếng Việt chỉ có `qu`), nên một cụm bắt đầu bằng `qw` không bóc được gì. Thử thêm `tiengDocDuoc(\'gi\')` (chữ “gì” đã bỏ dấu): luật bóc `gi` làm phụ âm đầu, phần còn lại rỗng, nên ra `false`. Dự án chấp nhận được vì chỉ xét **tỉ lệ** trên cả tin: vài tiếng bị đánh giá sai không làm tin bị chặn. Đó cũng là lý do một dấu hiệu lẻ không bao giờ đủ để chặn.',
      goi_y: ['Bóc đầu: `for (const pa of PHU_AM_DAU) { if (s.startsWith(pa)) { s = s.slice(pa.length); break; } }`.', 'Bóc cuối: điều kiện `s.length > 1 && s.endsWith(pc)`, cắt bằng `s.slice(0, -pc.length)`.', 'Tỉ lệ: lọc cụm `/^[a-z]+$/`, rồi `cum.filter(tiengDocDuoc).length / cum.length`.'],
      kiem: [
        { goi: 'tiengDocDuoc', vao: ['truong'], ra: true },
        { goi: 'tiengDocDuoc', vao: ['nghieng'], ra: true, bao: 'Thử ngh trước ng trước n.' },
        { goi: 'tiengDocDuoc', vao: ['quyen'], ra: true },
        { goi: 'tiengDocDuoc', vao: ['khuya'], ra: true },
        { goi: 'tiengDocDuoc', vao: ['oan'], ra: true, bao: 'Không có phụ âm đầu vẫn được.' },
        { goi: 'tiengDocDuoc', vao: ['bdjiwma'], ra: false },
        { goi: 'tiengDocDuoc', vao: ['abc'], ra: false },
        { goi: 'tiengDocDuoc', vao: ['k7mx4p'], ra: true, bao: 'Cụm có chữ số: bỏ qua, coi như đọc được.' },
        { goi: 'tyLeDocDuoc', vao: ['Đường Lê Lợi có ổ gà'], ra: 1 },
        { goi: 'tyLeDocDuoc', vao: ['Aaaabdjiwma'], ra: 0 },
        { goi: 'tyLeDocDuoc', vao: ['xin chào bdjiwma qwrtzp'], ra: 0.5 },
        { goi: 'tyLeDocDuoc', vao: ['59-X1 482.05'], ra: 1, bao: 'Không có cụm toàn chữ cái nào: trả 1.' }
      ] },
    { k: 'thu', id: '36t3', loai: 'js',
      de: 'Viết `coTuKhoa(vanBan, tuKhoa)`: bỏ dấu, chữ thường cho **cả hai**, tách thành từng tiếng theo mọi ký tự không phải `a-z0-9`; trả `true` khi các tiếng của từ khoá xuất hiện **liền nhau, trọn tiếng** trong văn bản.\n\nMã mẫu làm theo cách cũ: tìm chuỗi con trên chữ đã bỏ dấu. Bài này chưa xét dấu (đó là bài thử thách), nên một số câu vẫn khớp nhầm: kết quả mong đợi có ghi rõ.',
      mau: ma`
        const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

        function coTuKhoa(vanBan, tuKhoa) {
          return boDau(vanBan).includes(boDau(tuKhoa));
        }

        console.log(coTuKhoa('Tôi đã gặp cán bộ', 'da ga'));
      `,
      giai: ma`
        const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const tachTieng = (s) => boDau(s).split(/[^a-z0-9]+/).filter(Boolean);

        function coTuKhoa(vanBan, tuKhoa) {
          const tu = tachTieng(vanBan);
          const k = tachTieng(tuKhoa);
          if (k.length === 0) return false;
          for (let i = 0; i + k.length <= tu.length; i++) {
            if (k.every((x, j) => tu[i + j] === x)) return true;
          }
          return false;
        }

        console.log(coTuKhoa('Tôi đã gặp cán bộ', 'da ga'));
      `,
      giai_thich: 'Tìm chuỗi con thì `toi da gap can bo` chứa `da ga` (hai chữ đầu của “gặp”). So trọn tiếng thì `gap` khác `ga`, hết khớp nhầm. Nhưng “xin mẫu đơn” vẫn khớp `mau`, và “bổ sung” vẫn khớp `sung`: cùng một tiếng sau khi bỏ dấu. Muốn phân biệt phải giữ lại dấu, đó là bài thử thách. Từ khoá rỗng trả `false`: không có gì để khớp thì không khớp, đừng để `every` trên mảng rỗng trả `true` cho mọi văn bản.',
      goi_y: ['Tách: `boDau(s).split(/[^a-z0-9]+/).filter(Boolean)`.', 'Duyệt từng vị trí `i`, so `k.every((x, j) => tu[i + j] === x)`.', 'Từ khoá rỗng: trả `false` ngay.'],
      kiem: [
        { goi: 'coTuKhoa', vao: ['Tôi đã gặp cán bộ', 'da ga'], ra: false, bao: '“gặp” không phải “gà”: phải khớp trọn tiếng.' },
        { goi: 'coTuKhoa', vao: ['Có đá gà ăn tiền ở bãi đất trống', 'da ga'], ra: true },
        { goi: 'coTuKhoa', vao: ['TRỘM CẮP xe máy!!!', 'trom cap'], ra: true },
        { goi: 'coTuKhoa', vao: ['Kẻ trộm, cắp ví rồi chạy', 'trom cap'], ra: true, bao: 'Dấu câu chỉ là chỗ ngăn giữa hai tiếng.' },
        { goi: 'coTuKhoa', vao: ['cáp quang bị đứt', 'cap'], ra: true },
        { goi: 'coTuKhoa', vao: ['xe ô tô', 'o to'], ra: true },
        { goi: 'coTuKhoa', vao: ['gà trống', 'ga trong nha'], ra: false },
        { goi: 'coTuKhoa', vao: ['xin mẫu đơn', 'mau'], ra: true, bao: 'Chưa xét dấu nên còn khớp nhầm: bài thử thách sửa tiếp.' },
        { goi: 'coTuKhoa', vao: ['bất kỳ', ''], ra: false, bao: 'Từ khoá rỗng không khớp gì.' }
      ] },
    { k: 'may', tieu: 'Bộ lọc trong dự án', buoc: [
      'Liệt kê các dấu hiệu gõ bừa và điểm của từng cái: `grep -n "diem +=" server/src/lib/noi-dung-nham.js`. Rồi tìm ngưỡng kết luận: `grep -n "const nham" server/src/lib/noi-dung-nham.js`.',
      'Các ngưỡng trùng lặp: `grep -n "NGUONG\\|SO_TIN\\|PHUT_GOM" server/src/lib/duplicate.js`. Đọc chú thích ngay trên từng ngưỡng: nó được chọn từ đâu?',
      'Mở `server/src/lib/khop-tu-khoa.js`, đọc phần chú thích đầu tệp tới hết mục “CÁCH KHỚP”. Rồi mở `server/src/lib/phan-loai.js` trong trình soạn thảo, tìm (Ctrl+F) chuỗi `\'!` để xem những từ khoá nào phải gõ đúng dấu mới khớp.',
      'Tự nghĩ hai câu tố giác thật khác nhau về cùng một chủ đề (ví dụ hai vụ trộm xe khác nhau trong cùng phường) và tính Jaccard của chúng bằng hàm bạn viết ở bài 1. Có vượt 0,75 không?'
    ] },
    { k: 'tu-luan', id: '36-hai-loai-sai', de: 'Bộ lọc nào cũng có hai loại sai: **chặn nhầm** (tin thật bị chặn) và **bỏ lọt** (tin rác đi qua). (1) Với hộp thư tố giác, loại nào đắt hơn, vì sao? (2) Kể ít nhất ba cách dự án dùng để giảm thiệt hại khi chặn nhầm. (3) Sau sáu tháng chạy thật, bạn muốn biết ngưỡng gõ bừa còn hợp lý không. Bạn đo bằng cách nào, mà **không** đọc hay lưu nội dung tin của người dân nhiều hơn mức cần?',
      goi_y: 'Đạt khi nêu: (1) chặn nhầm đắt hơn: một tố giác thật bị mất là không hoàn tác được, người dân có thể không bao giờ gửi lại; bỏ lọt chỉ tốn công cán bộ xoá. (2) Ngưỡng dễ dãi và cần hai dấu hiệu mạnh; khác nguồn thì chỉ đánh dấu, không chặn; câu nhắc nói đúng dấu hiệu để người dân sửa và gửi lại; bộ lọc lỗi thì cho tin qua; (ngày [[80]]) chặn ngầm vẫn lưu đơn, khoá có hạn, cán bộ gỡ được. (3) Ghi lại `diem` và tên các dấu hiệu (`chiTiet`) của mỗi lần chặn, **không** ghi nội dung; đếm xem dấu hiệu nào gây chặn nhiều nhất; đếm số tin cán bộ đánh dấu rác mà bộ lọc đã cho qua; khi đổi ngưỡng thì chạy lại bộ test gồm các câu thật đã từng bị chặn oan (những câu ghi trong chú thích). Điểm cộng: nhận ra số người bị chặn rồi bỏ cuộc là con số khó đo nhất, và đó là lý do câu nhắc phải cụ thể.' }
  ],
  kiem: [
    { id: '36a', hoi: 'Băm SHA-256 nội dung bắt được kiểu trùng lặp nào?', chon: ['Mọi tin có cùng ý', 'Chỉ bản giống hệt từng byte: thêm một dấu chấm là lọt', 'Tin cùng chủ đề', 'Tin cùng người gửi'], dung: 1, giai: 'Vì thế cần chuẩn hoá mạnh và đo độ giống nhau.' },
    { id: '36b', hoi: 'Jaccard của hai tập từ {a, b, c, d} và {c, d, e, f} là bao nhiêu?', chon: ['0,5', '1', '0,67', '2 / 6, khoảng 0,33'], dung: 3, giai: 'Chung 2 từ (c, d); gộp lại 6 từ.' },
    { id: '36c', hoi: 'Vì sao `doTuongDong` có thêm phép bao hàm?', chon: ['Kẻ né độn thêm câu chào dài làm Jaccard tụt; nếu gần hết từ của tin ngắn nằm trong tin dài thì vẫn là trùng', 'Để chạy nhanh hơn', 'Để bắt lỗi chính tả', 'Để so được tin tiếng Anh'], dung: 0, giai: 'Chỉ áp dụng khi tin ngắn hơn đủ dài, tránh bắt nhầm câu chung chung.' },
    { id: '36d', hoi: 'Ngưỡng chặn tin trùng cùng nguồn được chọn thế nào?', chon: ['Đoán', 'Lấy 0,5 cho cân', 'Từ số đo thật: tin thật khác nhau giống nhau cao nhất 0,67, mánh né thấp nhất 0,79; đặt ở giữa', 'Do thư viện đặt sẵn'], dung: 2, giai: 'Ngưỡng nào cũng phải ghi lại nó đến từ đâu.' },
    { id: '36e', hoi: 'Hai tin **khác nguồn** giống nhau vượt ngưỡng. Dự án làm gì?', chon: ['Chặn cả hai', 'Chặn tin sau', 'Chỉ đánh dấu cho cán bộ: có thể cả xóm cùng báo một vụ thật', 'Xoá tin trước'], dung: 2, giai: 'Nhiều tin na ná từ nhiều nguồn thì ghi chú “nghi gửi hàng loạt”, vẫn không chặn.' },
    { id: '36f', hoi: 'Bộ lọc gõ bừa chặn một tin khi nào?', chon: ['Khi tổng điểm các dấu hiệu tới ngưỡng, tức cần ít nhất hai dấu hiệu mạnh; một dấu hiệu lẻ có thể là oan', 'Khi có một dấu hiệu bất kỳ', 'Khi tin ngắn hơn 20 ký tự', 'Khi có từ tiếng Anh'], dung: 0, giai: '“Thà bỏ lọt còn hơn chặn nhầm.”' },
    { id: '36g', hoi: 'Vì sao khớp từ khoá bằng chuỗi con trên chữ bỏ dấu là sai?', chon: ['Vì chậm', 'Vì không bắt được chữ hoa', 'Vì không chạy với tiếng Anh', '“Bổ sung” chứa “sung”, “đã gặp” chứa “da ga”: tin thường bị xếp khẩn, chen lên trên tin khẩn thật trong hàng chờ'], dung: 3, giai: 'Khớp theo trọn tiếng, và theo dấu.' },
    { id: '36h', hoi: 'Kiểm trùng lặp gặp lỗi CSDL. Dự án làm gì, vì sao?', chon: ['Chặn tin cho chắc', 'Ghi cảnh báo vào nhật ký và cho tin qua: lỗi của bộ lọc không được chặn người dân gửi ý kiến; các lớp chống phá khác vẫn đứng nguyên', 'Bỏ qua lặng lẽ, không ghi gì', 'Dừng cả máy chủ'], dung: 1, giai: '“An toàn” là an toàn cho tài sản cần bảo vệ: kênh báo tin của người dân.' }
  ],
  them: [
    { k: 'thu', id: '36u', loai: 'js', cao: true,
      de: 'Thử thách: viết `khop(vanBan, tuKhoa)` theo luật dấu của `khop-tu-khoa.js` (các hàm phụ `boDau`, `chuanTieng`, `tach` có sẵn):\n\n- Mỗi tiếng mô tả bằng ba thứ: `kd` (bỏ dấu), `cd` (`chuanTieng`, dấu thanh dồn cuối), `coDau` (`kd` khác tiếng gốc).\n- Tin “gõ có dấu” khi trong các tiếng có chữ cái, từ 30% trở lên `coDau`.\n- Một tiếng của văn bản khớp một tiếng của từ khoá khi `kd` bằng nhau, **và**: từ khoá không dấu; hoặc `cd` bằng nhau; hoặc (tiếng văn bản không dấu **và** từ khoá không có `!` **và** tin không gõ có dấu).\n- Từ khoá bắt đầu bằng `!` thì bỏ dấu `!` đi trước khi tách, và không bao giờ khớp tiếng thiếu dấu.\n- Các tiếng của từ khoá phải khớp liền nhau.',
      mau: ma`
        const boDau = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const DAU_THANH = /[̣̀́̃̉]/g;
        function chuanTieng(tieng) {
          const d = tieng.normalize('NFD');
          return d.replace(DAU_THANH, '') + (d.match(DAU_THANH) || []).join('');
        }
        const tach = (s) => String(s ?? '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

        function khop(vanBan, tuKhoa) {
          const tu = tach(vanBan).map(boDau);
          const k = tach(String(tuKhoa).replace(/^!/, '')).map(boDau);
          if (k.length === 0) return false;
          for (let i = 0; i + k.length <= tu.length; i++) {
            if (k.every((x, j) => tu[i + j] === x)) return true;
          }
          return false;
        }

        console.log(khop('Tôi xin bổ sung thông tin', '!súng'));
      `,
      giai: ma`
        const boDau = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
        const DAU_THANH = /[̣̀́̃̉]/g;
        function chuanTieng(tieng) {
          const d = tieng.normalize('NFD');
          return d.replace(DAU_THANH, '') + (d.match(DAU_THANH) || []).join('');
        }
        const tach = (s) => String(s ?? '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

        const moTa = (t) => {
          const kd = boDau(t);
          return { kd, cd: chuanTieng(t), coDau: kd !== t };
        };

        function khop(vanBan, tuKhoa) {
          let chuoiKhoa = String(tuKhoa ?? '');
          const chiCoDau = chuoiKhoa.startsWith('!');
          if (chiCoDau) chuoiKhoa = chuoiKhoa.slice(1);

          const tu = tach(vanBan).map(moTa);
          const k = tach(chuoiKhoa).map(moTa);
          if (k.length === 0) return false;

          const coChu = tu.filter((t) => /\p{L}/u.test(t.kd));
          const goCoDau = coChu.length > 0 && coChu.filter((t) => t.coDau).length / coChu.length >= 0.3;

          const khopTieng = (t, x) => {
            if (t.kd !== x.kd) return false;
            if (!x.coDau) return true;
            if (t.cd === x.cd) return true;
            return !t.coDau && !chiCoDau && !goCoDau;
          };

          for (let i = 0; i + k.length <= tu.length; i++) {
            if (k.every((x, j) => khopTieng(tu[i + j], x))) return true;
          }
          return false;
        }

        console.log(khop('Tôi xin bổ sung thông tin', '!súng'));
      `,
      giai_thich: 'Ba luật xếp chồng. Từ khoá không dấu giữ cách cũ (khớp mọi kiểu đánh dấu). Từ khoá có dấu đòi đúng dấu, trừ khi người viết rõ ràng **không bật bộ gõ** (cả tin không dấu): “co da ga an tien” vẫn khớp `đá gà`, còn “Tôi đã gặp, da gà ngon” thì không. Dấu `!` dành cho từ mà bản không dấu trùng một từ rất thông dụng: thà bỏ lọt “co sung” gõ không dấu (bảng từ khoá thật có cụm dài hơn để bắt ý đó) còn hơn coi mọi chữ “bổ sung” là súng. “Hoà Bình” và “hòa bình” khớp nhau nhờ `chuanTieng` dồn dấu thanh về cuối.',
      goi_y: ['`moTa(t)`: `{ kd: boDau(t), cd: chuanTieng(t), coDau: boDau(t) !== t }`.', '`goCoDau`: lọc tiếng có chữ cái (`/\\p{L}/u`), tỉ lệ `coDau` từ 0.3.', 'Luật cuối của `khopTieng`: `return !t.coDau && !chiCoDau && !goCoDau;`.'],
      kiem: [
        { goi: 'khop', vao: ['Tôi xin bổ sung thông tin', '!súng'], ra: false, bao: '“bổ sung” không phải súng.' },
        { goi: 'khop', vao: ['Nó có súng trong người', '!súng'], ra: true },
        { goi: 'khop', vao: ['no co sung trong nguoi', '!súng'], ra: false, bao: 'Dấu ! không bao giờ khớp tiếng thiếu dấu.' },
        { goi: 'khop', vao: ['Hôm qua tôi ăn da gà rán', 'đá gà'], ra: false, bao: 'Tin gõ có dấu: “da” không dấu là chữ thật.' },
        { goi: 'khop', vao: ['co da ga an tien o bai dat', 'đá gà'], ra: true, bao: 'Cả tin không dấu: coi như gõ thiếu dấu.' },
        { goi: 'khop', vao: ['Có đá gà ăn tiền', 'đá gà'], ra: true },
        { goi: 'khop', vao: ['Có đà gà', 'đá gà'], ra: false, bao: 'Sai dấu thanh.' },
        { goi: 'khop', vao: ['Phường Hoà Bình', 'hòa bình'], ra: true, bao: 'Dấu thanh đặt chỗ nào cũng được.' },
        { goi: 'khop', vao: ['xin mẫu đơn', '!máu'], ra: false },
        { goi: 'khop', vao: ['vết thương chảy máu nhiều', '!máu'], ra: true },
        { goi: 'khop', vao: ['TRỘM CẮP xe máy', 'trom cap'], ra: true, bao: 'Từ khoá không dấu khớp mọi cách đánh dấu.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'Wikipedia: hệ số Jaccard (tiếng Anh)', url: 'https://en.wikipedia.org/wiki/Jaccard_index', loai: 'doc' },
      { ten: 'javascript.info: Map và Set', url: 'https://javascript.info/map-set', loai: 'bai' },
      { ten: 'Google: độ chính xác, precision, recall (hai loại sai của bộ phân loại, tiếng Anh)', url: 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall', loai: 'bai' },
      { ten: 'Tìm video: “Jaccard similarity explained”', url: 'https://www.youtube.com/results?search_query=jaccard+similarity+explained', loai: 'video' }
    ] }
  ]
};
