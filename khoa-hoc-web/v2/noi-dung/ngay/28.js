'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 28,
  muc_tieu: [
    'Dùng thành thạo các phương thức chuỗi hay gặp: trim, toLowerCase/toUpperCase, includes, startsWith, slice, split/join, replaceAll, padStart; ghép chuỗi bằng template literal',
    'Hiểu chuỗi JavaScript là dãy đơn vị UTF-16: vì sao “Nguyễn” có thể dài 6, 7 hoặc 8, và một emoji dài 2',
    'Chuẩn hoá NFC trước khi so sánh; bỏ dấu để tìm bằng NFD + xoá dấu tổ hợp + đổi đ riêng, đúng như hàm dangTim của dự án',
    'Nhận ra các trò né bộ lọc bằng ký tự lạ (ký tự vô hình, chữ toàn khổ, chữ Kirin giả Latinh) và cách dự án gỡ chúng'
  ],
  hoc: [
    { k: 'p', t: 'Gần như mọi thứ hộp thư nhận vào là **chữ tiếng Việt**: nội dung tố giác, họ tên, địa chỉ, từ khoá cán bộ gõ vào ô tìm, chữ trích ra từ tệp Word cũ. Chữ có dấu là chỗ người mới học JavaScript vấp nhiều nhất, vì **trên màn hình trông giống nhau chưa chắc máy coi là giống nhau**. Ngày 2 ([[2]]) bạn đã biết chữ được lưu thành byte; hôm nay đi tiếp: JavaScript giữ chữ thế nào, và dự án phải làm gì để tìm “hoa binh” ra “Hoà Bình”.' },

    { k: 'h', t: 'Viết một chuỗi' },
    { k: 'ma', ngon: 'js', t: ma`
      const a = 'Khu phố 3';             // nháy đơn: lối của dự án
      const b = "Nhóm: tố giác";         // nháy kép: như nhau
      const ten = 'Lê Lợi';
      const c = \`Đường \${ten}, KP3\`;    // dấu huyền: template literal, chèn biến bằng \${…}
      const d = 'Dòng 1\nDòng 2';         // \n là xuống dòng
      const e = 'Nhà ông Hai\'s';         // \' là dấu nháy nằm trong chuỗi
    ` },
    { k: 'ds', t: [
      '**Template literal** (dấu huyền) gọn hơn hẳn phép `+` khi ghép nhiều mẩu, và được viết nhiều dòng.',
      'Chuỗi **không sửa được tại chỗ**. Mọi phương thức bên dưới trả về **chuỗi mới**, chuỗi cũ giữ nguyên: `s.trim()` mà không gán vào đâu thì như chưa làm gì.',
      'Mỗi ký tự có số thứ tự bắt đầu từ **0**: `\'KP3\'[0]` là `\'K\'`, `\'KP3\'.at(-1)` là `\'3\'` (đếm từ cuối).'
    ] },
    { k: 'canh', t: '**Template literal không phải công cụ ghép HTML hay câu SQL.** Ghép nội dung người gửi vào một chuỗi HTML (`\'<p>\' + noiDung + \'</p>\'`, hay cùng việc đó bằng dấu huyền) rồi đưa vào trang, hoặc ghép mã tra cứu vào câu `SELECT … WHERE ma = \'…\'`, là hai lỗ hổng kinh điển: người gửi tự viết thẻ HTML hoặc câu lệnh vào nội dung. Cách đúng học ở [[38]] (đưa chữ vào trang an toàn) và [[71]] (câu lệnh có tham số).' },

    { k: 'h', t: 'Những phương thức dùng hằng ngày' },
    { k: 'bang', dau: ['Phương thức', 'Ví dụ', 'Kết quả'],
      dong: [
        ['`trim()`', '`\'  K7MX4P \'.trim()`', '`\'K7MX4P\'` (bỏ khoảng trắng hai đầu)'],
        ['`toUpperCase()`, `toLowerCase()`', '`\'k7mx4p\'.toUpperCase()`', '`\'K7MX4P\'`'],
        ['`includes(x)`', '`\'Đường Lê Lợi\'.includes(\'Lê\')`', '`true`'],
        ['`startsWith(x)`, `endsWith(x)`', '`\'/quan-tri/ho-so\'.startsWith(\'/quan-tri\')`', '`true`'],
        ['`indexOf(x)`', '`\'KP3-A\'.indexOf(\'-\')`', '`3` (không có thì `-1`)'],
        ['`slice(dau, cuoi)`', '`\'K7MX4P\'.slice(0, 3)`', '`\'K7M\'` (từ vị trí 0 đến trước 3)'],
        ['`split(x)`', '`\'a,b,c\'.split(\',\')`', 'mảng `[\'a\', \'b\', \'c\']` ([[31]])'],
        ['`join(x)` (của mảng)', '`[\'a\', \'b\'].join(\' | \')`', '`\'a | b\'`'],
        ['`replaceAll(cu, moi)`', '`\'K7-MX-4P\'.replaceAll(\'-\', \'\')`', '`\'K7MX4P\'`'],
        ['`padStart(dai, kyTu)`', '`String(42).padStart(6, \'0\')`', '`\'000042\'`'],
        ['`replace(/…/g, moi)`', '`\'a   b\'.replace(/\\s+/g, \' \')`', '`\'a b\'`: mọi cụm khoảng trắng thành một dấu cách. Phần `/…/` là biểu thức chính quy, học kỹ ở [[35]]; hôm nay cứ dùng như công thức'],
        ['`normalize(\'NFC\')`', 'xem phần dưới', 'chuỗi đã chuẩn hoá']
      ] },
    { k: 'du-an', t: 'Máy chủ tra cứu hồ sơ (`server/src/routes/tracking.js`) đọc mã bà con gõ bằng đúng một dòng: `String(req.params.code || \'\').trim().toUpperCase()`. Ba phương thức nối nhau như một dây chuyền: đổi chắc chắn thành chuỗi (kể cả khi thiếu), bỏ khoảng trắng thừa, viết hoa. Gõ “ k7mx4p” trên điện thoại vẫn tra được “K7MX4P”.' },

    { k: 'h', t: 'Một dây chuyền làm sạch thật: sanitizeText' },
    { k: 'p', t: 'Mọi nội dung gửi lên đi qua hàm `sanitizeText` trong `server/src/lib/security.js` trước khi lưu. Đọc từng dòng (chú thích bên phải là của bài học):' },
    { k: 'ma', ngon: 'js', t: ma`
      export function sanitizeText(text, maxLength = CONTENT_MAX_LENGTH) {
        return String(text ?? '')
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')   // ký tự điều khiển
          .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')         // ký tự vô hình, đảo chiều
          .replace(/[ \t]{4,}/g, '   ')                                     // 4+ dấu cách -> 3
          .trim()
          .slice(0, maxLength);                                             // cắt theo trần độ dài
      }
    ` },
    { k: 'so', t: [
      '`String(text ?? \'\')`: người gửi có thể gửi số, mảng, `null` thay vì chuỗi ([[27]]). Đổi về chuỗi trước, hàm phía sau không bao giờ vấp.',
      'Xoá **ký tự điều khiển** (mã 0–31 trừ tab và xuống dòng): chúng không hiện ra nhưng có thể làm hỏng nhật ký, tệp xuất, màn hình cán bộ.',
      'Xoá **ký tự vô hình** (khoảng trắng không độ rộng U+200B…) và **ký tự đảo chiều** (U+202A–U+202E): phần dưới nói vì sao.',
      'Gộp cụm dấu cách dài, `trim`, rồi `slice` theo trần độ dài. Trần lúc viết bài là 2000 ký tự, cả ở máy chủ lẫn ô nhập (`maxLength` trong `ContentInput.tsx`). Đừng chép con số này vào đâu: tìm bằng `grep -rn "CONTENT_MAX_LENGTH =" server/src src`.'
    ] },

    { k: 'h', t: 'Bên trong một chuỗi: đơn vị UTF-16' },
    { k: 'p', t: 'Ngày 2 bạn thấy tệp lưu chữ bằng **UTF-8** (chữ “ệ” chiếm 3 byte). Bên trong JavaScript thì khác: chuỗi là dãy **đơn vị UTF-16**, mỗi đơn vị 2 byte, và **`.length` đếm số đơn vị**, không phải số chữ bạn nhìn thấy. Hầu hết chữ tiếng Việt dựng sẵn là 1 đơn vị. Emoji và các ký tự hiếm là 2 đơn vị (một “cặp”), có emoji ghép từ nhiều emoji còn dài hơn:' },
    { k: 'ma', ngon: 'js', t: ma`
      'Việt'.length            // 4
      '👍'.length              // 2   một hình, hai đơn vị
      [...'👍'].length          // 1   [...s] tách theo ký tự Unicode
      '👨‍👩‍👧'.length             // 8   gia đình = 3 người + 2 ký tự nối vô hình
      [...'👨‍👩‍👧'].length         // 5   vẫn chưa phải 1!
    ` },
    { k: 'ds', t: [
      '`for (const kyTu of s)` và `[...s]` đi theo **ký tự Unicode**, không chẻ đôi emoji. `s[i]` và `s.slice()` đi theo **đơn vị**, có thể cắt giữa một emoji.',
      'Muốn đếm đúng “số hình người đọc thấy” (kể cả emoji ghép) phải dùng `Intl.Segmenter`. Hiếm khi cần: với giới hạn độ dài, điều quan trọng là **trình duyệt và máy chủ đếm cùng một kiểu**. Dự án đếm `.length` ở cả hai đầu, và `maxlength` của ô nhập HTML cũng đếm đơn vị UTF-16, nên hai bên khớp.',
      'Cắt bằng `slice` trúng giữa một emoji thì còn lại “nửa ký tự”. Khi Node đổi sang UTF-8 để lưu, nửa đó thường thành ký tự thay thế `U+FFFD` (hình thoi đen có dấu hỏi): xấu một ký tự cuối, không hỏng dữ liệu.'
    ] },

    { k: 'h', t: 'Một chữ “ễ”, ba cách lưu' },
    { k: 'p', t: 'Unicode cho phép viết chữ có dấu theo hai lối: **dựng sẵn** (một ký tự “ễ”) hoặc **tổ hợp** (chữ gốc “e” theo sau là các **dấu tổ hợp**: dấu mũ U+0302, dấu ngã U+0303). Thậm chí trộn: “ê” dựng sẵn + dấu ngã tổ hợp. Cả ba **hiện y hệt** trên màn hình:' },
    { k: 'ma', ngon: 'js', t: ma`
      const a = 'Nguy\u1EC5n';         // ễ dựng sẵn            -> length 6
      const b = 'Nguy\u00EA\u0303n';   // ê dựng sẵn + dấu ngã  -> length 7
      const c = 'Nguye\u0302\u0303n';  // e + dấu mũ + dấu ngã  -> length 8

      a === b                           // false  ✗ cùng một họ, máy bảo khác
      a === c.normalize('NFC')          // true   ✓ chuẩn hoá rồi mới so
    ` },
    { k: 'p', t: 'Chuyện này không hiếm. Bộ gõ **Unikey** có bảng mã “Unicode tổ hợp” bên cạnh “Unicode dựng sẵn”; tên tệp trên máy Mac thường ở dạng tổ hợp; chữ chép từ PDF có khi ra tổ hợp. Hậu quả nếu không chuẩn hoá: cán bộ tìm “Nguyễn” không ra hồ sơ gõ kiểu tổ hợp; bộ chặn tin trùng tưởng hai bản là hai tin khác nhau; người gõ tổ hợp chạm trần 2000 sớm hơn vì mỗi chữ tốn nhiều đơn vị hơn.' },
    { k: 'bang', dau: ['Dạng', 'Làm gì', 'Dùng khi'],
      dong: [
        ['**NFC**', 'Gộp về dạng dựng sẵn (“ễ” 1 ký tự)', 'So sánh, lưu, đếm độ dài. Dạng mặc định nên dùng'],
        ['**NFD**', 'Tách ra chữ gốc + các dấu tổ hợp', 'Bước giữa để **bỏ dấu**: tách xong xoá dấu đi'],
        ['**NFKC**', 'Như NFC, cộng đổi ký tự “tương thích” về dạng thường: chữ toàn khổ `ｘｉｎ` thành `xin`, `x²` thành `x2`, `ﬁ` thành `fi`', 'Chỉ để **soi** (từ cấm, từ khoá), không để lưu: nó làm đổi nghĩa nội dung (`x²` không phải `x2`)']
      ] },
    { k: 'du-an', t: 'Hàm `chuanHoa` trong `server/src/lib/chuan-hoa-van-ban.js` (làm sạch chữ trích từ tệp đính kèm) gọi `.normalize(\'NFC\')` ngay sau khi đổi `\\r\\n` thành `\\n`, rồi mới xoá ký tự vô hình, đổi các loại khoảng trắng lạ (khoảng trắng không ngắt U+00A0, khoảng trắng toàn khổ U+3000…) thành dấu cách thường, gộp dấu cách và cắt dòng trống thừa. Thử ngay: `chuanHoa(\'a\\u200Bb\\r\\n\\r\\n\\r\\n\\r\\nc  d\')` ra `\'ab\\n\\nc d\'`.' },

    { k: 'h', t: 'Bỏ dấu để tìm' },
    { k: 'p', t: 'Cán bộ gõ “hoa binh” (không bật bộ gõ, hoặc lười gõ dấu) phải ra hồ sơ có chữ “Hoà Bình”. Cách làm: so **bản không dấu** của câu tìm với **bản không dấu** của nội dung. Đây là hàm `dangTim` của dự án (dải dấu viết lại bằng mã `\\u` cho dễ đọc, thêm chú thích):' },
    { k: 'ma', ngon: 'js', t: ma`
      /** Dạng để TÌM: không dấu, chữ thường, đ -> d, một khoảng trắng */
      export function dangTim(text) {
        return String(text ?? '').normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')   // xoá mọi dấu tổ hợp
          .replace(/[đĐ]/g, 'd')             // đ không tách được, đổi riêng
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();
      }
    ` },
    { k: 'so', t: [
      '`normalize(\'NFD\')` tách “ệ” thành “e” + dấu nặng + dấu mũ.',
      '`/[\\u0300-\\u036f]/g` là khối **dấu tổ hợp** của Unicode (huyền, sắc, hỏi, ngã, nặng, mũ, móc, trăng… đều nằm trong khối này). Xoá hết là còn chữ gốc. (Trong tệp thật, chỗ này viết thẳng các ký tự dấu thay vì mã `\\u…`, nên trên màn hình trông như một cặp ngoặc vuông gần trống: cùng một nghĩa.)',
      '**“đ” không phải “d” có dấu**: nó là một chữ riêng (U+0111), NFD không tách nó. Thiếu bước này thì “Đường” thành “Đuong”, tìm “duong” không ra. Đây là lỗi hay gặp nhất khi tự viết hàm bỏ dấu.',
      'Chữ thường, gộp khoảng trắng: “  Hoà   Bình ” thành “hoa binh”.'
    ] },
    { k: 'p', t: 'Bản không dấu còn gỡ một chuyện mà NFC không gỡ được: **kiểu đặt dấu cũ và mới**. “Hoà” (dấu trên chữ a) và “Hòa” (dấu trên chữ o) đều đúng chính tả, nhưng **khác nhau kể cả sau NFC**, vì dấu nằm trên hai chữ khác nhau. Không dấu thì cả hai là “hoa”. Trang cán bộ dùng cách này để tìm trong **chữ trích từ tệp đính kèm**: `server/src/routes/admin/submissions.js` gọi `dangTim(q)` cho câu tìm và so với cột `noi_dung_tim`, nơi hàng đợi trích chữ đã lưu sẵn `dangTim(noiDung)` của mỗi tệp. Chú thích trong mã cho ví dụ: gõ “huynh van luy” ra “Huỳnh Văn Lũy”. Cũng chú thích đó ghi một điều về riêng tư: hồ sơ **đã xoá danh tính** thì không tìm qua chữ trong tệp nữa, vì người dân đã xin xoá thì chữ trong tệp của họ không được thành thứ gõ là ra.' },
    { k: 'canh', t: '**Bỏ dấu là làm mất thông tin.** “đông người” và “mưa dông”, “đầu hẻm” và “dầu” thành giống nhau khi bỏ dấu. Dùng bản không dấu để **tìm** thì được: ra thừa vài kết quả, người đọc tự loại. Đừng dùng nó để **quyết định** (chặn, phân loại, tính mức khẩn). Trợ lý hỏi đáp của dự án (`src/tro-ly/dong-co.js`) giữ hai dạng cho mỗi tiếng: bản không dấu để tra, bản **còn dấu** để so, và dồn dấu thanh về cuối tiếng để “hoà” bằng “hòa” mà “đầu” vẫn khác “dầu”.' },
    { k: 'meo', t: 'Tô vàng từ khoá trong kết quả tìm khó hơn tưởng: so trên bản không dấu, nhưng tô trên bản gốc. Nếu bỏ dấu làm chuỗi ngắn đi (NFD rồi xoá dấu thì không, nhưng emoji, “ﬁ”… thì có), vị trí tìm thấy lệch khỏi vị trí cần tô. `src/utils/chuTrongTep.ts` có hàm `boDauMotChu` bỏ dấu **từng ký tự một và luôn trả về đúng một ký tự**, ghi rõ lý do: “để vị trí trong chuỗi không lệch”.' },

    { k: 'h', t: 'Trò né bằng ký tự lạ' },
    { k: 'p', t: 'Kẻ phá muốn lọt qua bộ lọc từ khoá hay bộ chặn tin trùng sẽ làm chữ **trông như cũ nhưng máy đọc khác đi**. Dự án gặp và gỡ từng kiểu:' },
    { k: 'bang', dau: ['Kiểu né', 'Ví dụ', 'Dự án gỡ ở đâu'],
      dong: [
        ['Ký tự vô hình chen giữa chữ', '“chuyển” + U+200B + “khoản”: trông y hệt “chuyểnkhoản”, máy thấy hai từ', '`sanitizeText` và `chuanHoa` xoá U+200B–U+200D, U+2060, U+FEFF'],
        ['Ký tự đảo chiều', 'tên tệp “anh” + U+202E + “gpj.exe” **hiện ra** thành “anhexe.jpg”', '`sanitizeText` xoá U+202A–U+202E; tệp thì kiểm theo nội dung thật, không theo đuôi tên ([[85]])'],
        ['Chữ toàn khổ', '`ｘｉｎ ｃｈàｏ`', '`containsProfanity` gọi `normalize(\'NFKC\')` trước khi soi'],
        ['Chữ Kirin, Hy Lạp giống Latinh', '“khоản” với chữ “о” Kirin (U+043E), mắt không phân biệt được', 'bảng `DONG_HINH` trong `security.js` đổi `а е о р с у х…` về Latinh trước khi soi'],
        ['Chấm, gạch chen giữa; chữ lặp', '“x.i.n”, “xinnnn”', '`containsProfanity` soi thêm bản đã bỏ `. - _ *` và bản gộp chữ lặp']
      ] },
    { k: 'luat', t: 'Allow-list, không deny-list. Không ai liệt kê hết được ký tự lạ; vì vậy bước cuối của `chuanHoaManh` (chống tin trùng, [[36]]) là **chỉ giữ** `a-z`, `0-9` và khoảng trắng sau khi bỏ dấu: mọi thứ khác, kể cả ký tự chưa ai nghĩ tới, thành dấu cách.' },

    { k: 'h', t: 'Phông chữ cũ: TCVN3 và VNI' },
    { k: 'p', t: 'Trước Unicode, văn bản tiếng Việt gõ bằng phông riêng: **.VnTime** (bảng mã TCVN3) hay **VNI-Times**. Mỗi phông “mượn” các ô ký tự Latin để vẽ chữ Việt. Mở văn bản đó bằng phông thường thì ra chữ lạ: “Céng hßa x· héi” (TCVN3), “Coäng hoøa xaõ hoäi” (VNI). Bà con và cơ quan vẫn còn gửi tệp Word, PDF cũ kiểu này, nên khi trích chữ từ tệp đính kèm (`server/src/lib/trich-chu/`), dự án chuyển về Unicode để cán bộ đọc và tìm được.' },
    { k: 'du-an', t: 'Ba bài học trong `chuan-hoa-van-ban.js` dùng được ở mọi nơi:\n\n**Bảng lớn thì sinh bằng máy, đừng gõ tay.** Bảng TCVN3 được dựng theo khoảng byte, lấy từ bộ chuyển mã iconv của glibc; bảng VNI dựng theo quy tắc ghép nguyên âm + dấu, rồi đối chiếu với một tệp mẫu trong `server/tests/fixtures/`. Gõ tay hơn trăm cặp ký tự là chắc chắn có chỗ sai mà không ai thấy.\n\n**Đoán thận trọng, theo từng dòng.** Dòng đã có chữ Việt Unicode thì không đụng tới; dòng “5 × 3 · 2” hay “Hoà Bình” không bị đổi nhầm. Chuyển nhầm một văn bản đúng còn tệ hơn để nguyên một văn bản cũ.\n\n**Thứ tự các bước quan trọng.** Mã ghi: đoán phông cũ **trước** khi xoá gạch mềm, “vì trong TCVN3, gạch mềm (AD) là chữ ư”. Xoá trước thì chữ “ư” biến mất khỏi mọi văn bản cũ.' }
  ],
  lam: [
    { k: 'thu', id: '28t', loai: 'js',
      de: 'Mã mẫu có bốn biến. Viết thêm để in ra **đúng sáu dòng** sau, theo thứ tự:\n\n1. `K7MX4P`: tạo `const ma` từ `maNhap` (bỏ khoảng trắng hai đầu, viết hoa, bỏ dấu gạch).\n2. `6`: độ dài của `ma`.\n3. `HS-000042`: dùng **template literal** và `padStart` với `soHoSo`.\n4. `true`: `nhom` có bắt đầu bằng `Nhóm:` không.\n5. `tố giác`: phần của `nhom` sau chữ `Nhóm: ` (dùng `slice`).\n6. `Phường 1 | Phường 2 | Phường 3`: tách `phuong` theo dấu phẩy rồi nối lại bằng `\' | \'`.',
      mau: ma`
        const maNhap = '  k7mx-4p ';
        const soHoSo = 42;
        const nhom = 'Nhóm: tố giác';
        const phuong = 'Phường 1,Phường 2,Phường 3';

        console.log(maNhap);
      `,
      giai: ma`
        const maNhap = '  k7mx-4p ';
        const soHoSo = 42;
        const nhom = 'Nhóm: tố giác';
        const phuong = 'Phường 1,Phường 2,Phường 3';

        const ma = maNhap.trim().toUpperCase().replaceAll('-', '');
        console.log(ma);
        console.log(ma.length);
        console.log(\`HS-\${String(soHoSo).padStart(6, '0')}\`);
        console.log(nhom.startsWith('Nhóm:'));
        console.log(nhom.slice(6));
        console.log(phuong.split(',').join(' | '));
      `,
      giai_thich: 'Phương thức chuỗi nối thành dây chuyền vì mỗi cái trả về một chuỗi mới: `maNhap.trim().toUpperCase().replaceAll(\'-\', \'\')`. Máy chủ tra cứu làm đúng hai bước đầu (`trim().toUpperCase()`) với mã bà con gõ. `padStart` cần một **chuỗi** nên phải `String(soHoSo)` trước. `\'Nhóm: \'` dài 6 ký tự (chữ “ó” dựng sẵn là 1), nên `slice(6)` lấy phần còn lại.',
      goi_y: ['`const ma = maNhap.trim().toUpperCase().replaceAll(\'-\', \'\');`', 'Template literal mở và đóng bằng dấu huyền (phím bên trái số 1), chèn giá trị bằng `${…}`. Giữa hai dấu huyền viết `HS-${String(soHoSo).padStart(6, \'0\')}`.', '`phuong.split(\',\')` ra một mảng; `.join(\' | \')` nối mảng lại thành chuỗi.'],
      kiem: [{ log: 'K7MX4P' }, { log: '6' }, { log: 'HS-000042' }, { log: 'true' }, { log: 'tố giác' }, { log: 'Phường 1 | Phường 2 | Phường 3' }, { log_so: 6 }, { ma_co: 'padStart' }, { ma_co: '${' }, { khong_loi: true }] },
    { k: 'thu', id: '28t2', loai: 'js',
      de: 'Viết `cungTen(a, b)` trả về `true` khi hai họ tên **là một**, bỏ qua những khác biệt chỉ do cách gõ:\n\n- khoảng trắng thừa ở hai đầu hoặc giữa các chữ;\n- chữ hoa, chữ thường;\n- chữ dựng sẵn hay tổ hợp (Unikey bảng mã khác nhau).\n\nNhưng **dấu khác là người khác**: “Nguyễn Văn An” và “Nguyen Van An” không phải một (so họ tên thì không bỏ dấu). Gợi ý: viết một hàm phụ `chuan(s)` rồi so `chuan(a) === chuan(b)`. Gộp khoảng trắng bằng công thức `.replace(/\\s+/g, \' \')`.',
      mau: ma`
        function cungTen(a, b) {
          return a === b;
        }
        console.log(cungTen('Nguyễn Văn An', '  nguyễn văn AN '));
      `,
      giai: ma`
        function chuan(s) {
          return String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
        }
        function cungTen(a, b) {
          return chuan(a) === chuan(b);
        }
        console.log(cungTen('Nguyễn Văn An', '  nguyễn văn AN '));
      `,
      giai_thich: 'Thứ tự trong `chuan` không quan trọng lắm ở đây, nhưng thói quen tốt là **NFC trước tiên**: mọi bước sau làm việc trên một dạng thống nhất. Bài này cố ý **giữ dấu**: bỏ dấu để tìm thì được (ra thừa), còn để kết luận “hai người là một” thì sai (“Đinh Lan” và “Dinh Lan” là hai người). Mỗi việc một mức chuẩn hoá: so danh tính giữ dấu, tìm kiếm bỏ dấu, chặn trùng bỏ cả dấu câu.',
      goi_y: ['`String(s ?? \'\')` để `null` cũng chạy được.', 'Dây chuyền: `.normalize(\'NFC\').toLowerCase().replace(/\\s+/g, \' \').trim()`.', 'Không có bước bỏ dấu nào cả.'],
      kiem: [
        { goi: 'cungTen', vao: ['Nguyễn Văn An', 'Nguyễn Văn An'], ra: true },
        { goi: 'cungTen', vao: ['Nguyễn Văn An', '  nguyễn văn AN '], ra: true },
        { goi: 'cungTen', vao: ['Nguyễn  Văn   An', 'Nguyễn Văn An'], ra: true, bao: 'Khoảng trắng thừa ở giữa phải được gộp.' },
        { goi: 'cungTen', vao: ['Nguye\u0302\u0303n Văn An', 'Nguy\u1EC5n Văn An'], ra: true, bao: 'Một bên gõ kiểu tổ hợp: phải normalize(\'NFC\') trước khi so.' },
        { goi: 'cungTen', vao: ['Nguy\u00EA\u0303n Văn An', 'nguy\u1EC5n văn an'], ra: true },
        { goi: 'cungTen', vao: ['Nguyễn Văn An', 'Nguyen Van An'], ra: false, bao: 'Dấu khác là người khác: so họ tên thì không bỏ dấu.' },
        { goi: 'cungTen', vao: ['Đinh Lan', 'Dinh Lan'], ra: false },
        { goi: 'cungTen', vao: ['Lê An', 'Lê Ân'], ra: false }
      ] },
    { k: 'thu', id: '28t3', loai: 'js',
      de: 'Viết lại `dangTim(text)` của dự án: trả về **bản để tìm** của một chuỗi: không dấu, chữ thường, “đ/Đ” thành “d”, mọi cụm khoảng trắng thành một dấu cách, bỏ khoảng trắng hai đầu. `null` hay `undefined` cho ra chuỗi rỗng.\n\nMã mẫu đã bỏ được dấu nhưng còn **hai** chỗ thiếu. Chạy thử với “Đường” để thấy chỗ thứ nhất.',
      mau: ma`
        function dangTim(text) {
          return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        }
        console.log(dangTim('Đường Lê Lợi'));
      `,
      giai: ma`
        function dangTim(text) {
          return String(text ?? '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[đĐ]/g, 'd')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
        }
        console.log(dangTim('Đường Lê Lợi'));
      `,
      giai_thich: 'Mã mẫu in ra “đuong le loi”: dấu mất hết nhưng chữ “đ” còn nguyên, vì “đ” là một chữ riêng, NFD không tách. Chỗ thiếu thứ hai là `text.normalize` khi `text` là `null`: báo lỗi “Cannot read properties of null”. Ô tìm để trống gửi lên `null` là chuyện thường; `String(text ?? \'\')` chặn từ đầu.',
      goi_y: ['Thêm `.replace(/[đĐ]/g, \'d\')` sau bước xoá dấu.', 'Mở đầu bằng `String(text ?? \'\')` thay cho `text`.', 'Cuối dây chuyền: `.replace(/\\s+/g, \' \').trim()`.'],
      kiem: [
        { goi: 'dangTim', vao: ['Đường Lê Lợi'], ra: 'duong le loi', bao: '“đ” không tách được khi NFD: phải đổi riêng.' },
        { goi: 'dangTim', vao: ['  Hoà   Bình '], ra: 'hoa binh' },
        { goi: 'dangTim', vao: ['Hòa Bình'], ra: 'hoa binh', bao: 'Kiểu dấu cũ và mới phải ra cùng một chuỗi.' },
        { goi: 'dangTim', vao: ['ĐẮK LẮK'], ra: 'dak lak' },
        { goi: 'dangTim', vao: ['Nguye\u0302\u0303n'], ra: 'nguyen' },
        { goi: 'dangTim', vao: ['Phường 1\nKP3'], ra: 'phuong 1 kp3' },
        { goi: 'dangTim', vao: [null], ra: '', bao: 'null phải ra chuỗi rỗng, không báo lỗi.' },
        { goi: 'dangTim', vao: [''], ra: '' }
      ] },
    { k: 'may', tieu: 'Soi chữ tiếng Việt trên máy bạn', buoc: [
      'F12 → Console. Gõ `\'Nguy\\u1EC5n\'.length` rồi `\'Nguye\\u0302\\u0303n\'.length`, so hai chuỗi bằng `===`, rồi so sau khi `.normalize(\'NFC\')`. Gõ tiếp `\'đ\'.normalize(\'NFD\').length` và `\'abc\'.includes(\'\')`: kết quả thứ hai sẽ dùng ở bài thử thách.',
      'Mở Unikey (nếu có), chuyển bảng mã sang “Unicode tổ hợp”, gõ “Nguyễn” vào Console trong dấu nháy và xem `.length`. Nhớ chuyển lại “Unicode dựng sẵn”.',
      'Trong thư mục dự án, chạy thẳng hàm thật bằng Node: `node --input-type=module -e "import { dangTim, vniSangUnicode } from \'./server/src/lib/chuan-hoa-van-ban.js\'; console.log(dangTim(\'  Hoà   Bình \'), vniSangUnicode(\'Coäng hoøa xaõ hoäi\'))"`.',
      'Đếm xem dự án có bao nhiêu hàm bỏ dấu: `grep -rn "normalize(\'NFD\')" server/src src`. Mở từng chỗ, xem nó có đổi “đ” không và nó dùng để **tìm** hay để **quyết định**. Nếu thấy chỗ nào nghi sai, ghi lại theo luật 9 (vào `docs/NO-KY-THUAT.md`), đừng tiện tay sửa.',
      'Nhìn ký tự vô hình: `sed -n 205,206p server/src/lib/chuan-hoa-van-ban.js | cat -A`. Trong trình soạn thảo, lớp ký tự ở đó trông như rỗng `[-]`; `cat -A` cho thấy các byte của chúng. (Số dòng có thể đã đổi: tìm dòng có `normalize(\'NFC\')` trong hàm `chuanHoa` rồi xem hai dòng ngay sau.)'
    ] },
    { k: 'tu-luan', id: '28-tim', de: 'Cán bộ gõ “hoa binh” vào ô tìm hồ sơ. Kể **bốn** dạng chữ khác nhau mà một hồ sơ có thể chứa địa danh này (gợi ý: kiểu dấu, cách gõ, phông chữ của tệp đính kèm, chữ hoa) và nói bước nào trong dự án làm cho mỗi dạng tìm ra được. Sau đó nêu **một** trường hợp mà tìm không dấu ra kết quả thừa, và vì sao chấp nhận điều đó ở ô tìm nhưng không chấp nhận ở bộ phân loại tin.',
      goi_y: 'Ví dụ đạt: (1) “Hoà Bình” dấu kiểu cũ và (2) “Hòa Bình” kiểu mới: khác nhau kể cả sau NFC, dangTim bỏ dấu nên cả hai thành “hoa binh”. (3) Gõ bằng Unikey “Unicode tổ hợp”: NFD trong dangTim tách hết, rồi xoá dấu; với việc lưu và so thì chuanHoa đã NFC. (4) Tệp Word phông .VnTime: chuyển TCVN3 sang Unicode khi trích chữ (chuanHoa với doanTcvn3), rồi lưu cột dangTim. (5) “HOÀ BÌNH” chữ hoa: toLowerCase. Kết quả thừa: “hoa binh” cũng khớp “hòa bình” (danh từ chung) hay “hoa bình” (lọ hoa), “dong” khớp cả “đông” và “dông”. Ở ô tìm, người đọc tự loại kết quả thừa, còn bỏ sót một hồ sơ mới là tai hại. Bộ phân loại tự quyết định thay người, nhầm “mưa dông” thành “đông người” là xếp sai mức khẩn: phải so còn dấu.' }
  ],
  kiem: [
    { id: '28a', hoi: 'Hai chuỗi “Nguyễn”, một gõ bằng Unikey bảng mã dựng sẵn, một bằng bảng mã tổ hợp. `a === b` cho ra gì?', chon: ['`true`, vì trông giống nhau', 'Báo lỗi', '`false`: dãy ký tự khác nhau; phải `normalize(\'NFC\')` cả hai rồi mới so', '`true` nếu cùng phông chữ'], dung: 2, giai: 'Màn hình vẽ giống nhau, nhưng một bên là “ễ” (1 ký tự), bên kia là “e” + hai dấu tổ hợp.' },
    { id: '28b', hoi: '`\'đ\'.normalize(\'NFD\')` cho ra gì?', chon: ['Vẫn là “đ”: đây là một chữ riêng, không tách thành “d” + dấu; hàm bỏ dấu phải đổi đ riêng', '“d” và một dấu tổ hợp', '“d”', 'Chuỗi rỗng'], dung: 0, giai: 'Vì vậy dangTim có thêm `.replace(/[đĐ]/g, \'d\')`.' },
    { id: '28c', hoi: '`\'👍\'.length` là bao nhiêu?', chon: ['0', '1', '2: emoji này cần một cặp đơn vị UTF-16', '4'], dung: 2, giai: '`.length` đếm đơn vị UTF-16. `[...\'👍\'].length` mới là 1.' },
    { id: '28d', hoi: 'Vì sao bản không dấu chỉ nên dùng để **tìm**, không dùng để **phân loại** hay **chặn** tin?', chon: ['Vì nó chậm hơn', 'Vì nó tốn bộ nhớ', 'Vì MySQL không lưu được chữ không dấu', 'Vì bỏ dấu làm mất thông tin: “đông người” và “mưa dông” thành như nhau, quyết định dựa trên đó dễ sai'], dung: 3, giai: 'Tìm ra thừa thì người đọc tự loại; quyết định sai thì không ai sửa.' },
    { id: '28e', hoi: 'Kẻ phá chen ký tự U+200B (khoảng trắng không độ rộng) vào giữa một từ để lọt bộ lọc. Ở máy chủ, chỗ nào gỡ nó?', chon: ['Không chỗ nào, vì không nhìn thấy', '`sanitizeText` xoá dải U+200B–U+200F (và các ký tự vô hình khác) trước khi lưu', 'Trình duyệt tự xoá', 'MySQL tự xoá'], dung: 1, giai: 'Kiểm ở máy chủ (luật 2): trình duyệt có thể gửi bất cứ ký tự nào.' },
    { id: '28f', hoi: '`\'Báo cáo tuần\'.includes(\'\')` cho ra gì?', chon: ['`false`', 'Báo lỗi', '`true`: chuỗi rỗng “nằm trong” mọi chuỗi, nên từ khoá rỗng phải bị chặn trước', '`undefined`'], dung: 2, giai: 'Một bộ lọc nhận từ khoá rỗng sẽ khớp với mọi tin.' },
    { id: '28g', hoi: 'Khi nào dùng `normalize(\'NFKC\')`?', chon: ['Khi **soi** từ cấm, từ khoá: đổi chữ toàn khổ về chữ thường. Không dùng để lưu vì nó đổi nội dung (`x²` thành `x2`)', 'Mọi lúc thay cho NFC', 'Để bỏ dấu tiếng Việt', 'Để mã hoá nội dung'], dung: 0, giai: 'containsProfanity dùng NFKC trên một bản sao để soi; nội dung lưu vẫn nguyên.' },
    { id: '28h', hoi: 'Bảng chuyển phông TCVN3 trong `chuan-hoa-van-ban.js` được làm ra thế nào?', chon: ['Chép tay từ một trang web', 'Gọi một dịch vụ dịch trên mạng', 'Dựng theo khoảng byte lấy từ bộ chuyển mã iconv của glibc, không chép tay; bảng VNI dựng theo quy tắc rồi đối chiếu tệp mẫu', 'Để trình duyệt tự đoán'], dung: 2, giai: 'Bảng hơn trăm cặp mà gõ tay là chắc chắn có chỗ sai.' }
  ],
  them: [
    { k: 'thu', id: '28u', loai: 'js', cao: true,
      de: 'Thử thách: viết `soiTuKhoa(noiDung, tuKhoa)` trả về `true` khi nội dung chứa từ khoá, **không bị lừa** bởi các trò né đã học:\n\n- chữ hoa/thường, có dấu/không dấu, “đ”;\n- ký tự vô hình U+200B, U+200C, U+200D, U+2060, U+FEFF chen vào;\n- chữ toàn khổ (`ｃｈｕｙển`);\n- chữ Kirin giống Latinh: `а е о р с у х` (U+0430, U+0435, U+043E, U+0440, U+0441, U+0443, U+0445);\n- từ khoá rỗng (sau khi làm sạch) thì trả về `false`.\n\nGợi ý: viết `lamSach(s)` làm theo thứ tự NFKC → chữ thường → xoá ký tự vô hình → đổi chữ Kirin (duyệt `for…of`, tra trong một đối tượng) → bỏ dấu như `dangTim`. Rồi so bằng `includes`.',
      mau: ma`
        function soiTuKhoa(noiDung, tuKhoa) {
          return noiDung.toLowerCase().includes(tuKhoa.toLowerCase());
        }
        console.log(soiTuKhoa('Chuyển khoản gấp', 'chuyen khoan'));
      `,
      giai: ma`
        const DONG_HINH = {   // chữ Kirin trông như Latinh
          '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0440': 'p',
          '\u0441': 'c', '\u0443': 'y', '\u0445': 'x'
        };

        function lamSach(s) {
          const t = String(s ?? '').normalize('NFKC').toLowerCase()
            .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
          let ra = '';
          for (const kyTu of t) ra += DONG_HINH[kyTu] ?? kyTu;
          return ra.normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/\s+/g, ' ')
            .trim();
        }

        function soiTuKhoa(noiDung, tuKhoa) {
          const k = lamSach(tuKhoa);
          return k !== '' && lamSach(noiDung).includes(k);
        }
        console.log(soiTuKhoa('Chuyển khoản gấp', 'chuyen khoan'));
      `,
      giai_thich: 'Thứ tự có lý do: NFKC trước để chữ toàn khổ thành chữ thường **trước khi** chữ thường hoá và tra bảng; chữ thường hoá trước khi tra `DONG_HINH` để bảng chỉ cần chữ nhỏ (chữ Kirin hoa “О” cũng thành “о”). `k !== \'\'` chặn từ khoá rỗng, vì `\'\'` nằm trong mọi chuỗi. Còn một chỗ yếu cố ý để lại: `includes` khớp **giữa từ**, nên “chuyen khoan” khớp cả “chuyển khoảng”. Khớp theo ranh giới từ là việc của `khop-tu-khoa.js`, học ở [[36]].',
      goi_y: ['Bảng đổi: `const DONG_HINH = { \'а\': \'a\', \'о\': \'o\', … }` (gõ chữ Kirin bằng `\'\\u0430\'`, `\'\\u043E\'`… nếu bàn phím không có).', 'Đổi từng ký tự: `for (const kyTu of t) ra += DONG_HINH[kyTu] ?? kyTu;`.', 'Kết thúc: `return k !== \'\' && lamSach(noiDung).includes(k);`.'],
      kiem: [
        { goi: 'soiTuKhoa', vao: ['Chuyển khoản gấp cho tôi', 'chuyen khoan'], ra: true },
        { goi: 'soiTuKhoa', vao: ['CHUYỂN KHOẢN GẤP', 'chuyển khoản'], ra: true },
        { goi: 'soiTuKhoa', vao: ['Chuy\u200Bển kho\u2060ản gấp', 'chuyen khoan'], ra: true, bao: 'Ký tự vô hình chen giữa chữ phải bị xoá.' },
        { goi: 'soiTuKhoa', vao: ['ｃｈｕｙển ｋｈｏản', 'chuyen khoan'], ra: true, bao: 'Chữ toàn khổ: cần normalize(\'NFKC\').' },
        { goi: 'soiTuKhoa', vao: ['Chuy\u0435n kh\u043Ean', 'chuyen khoan'], ra: true, bao: 'Chữ Kirin giống Latinh phải được đổi về Latinh.' },
        { goi: 'soiTuKhoa', vao: ['CHUY\u0415N KH\u041EAN', 'chuyen khoan'], ra: true, bao: 'Chữ Kirin viết hoa: chữ thường hoá trước rồi mới tra bảng.' },
        { goi: 'soiTuKhoa', vao: ['Đường bị ngập', 'duong'], ra: true },
        { goi: 'soiTuKhoa', vao: ['Mất xe máy ở chợ', 'chuyen khoan'], ra: false },
        { goi: 'soiTuKhoa', vao: ['Nội dung bất kỳ', ''], ra: false, bao: 'Từ khoá rỗng không được khớp với mọi tin.' },
        { goi: 'soiTuKhoa', vao: ['Nội dung bất kỳ', ' \u200B '], ra: false, bao: 'Từ khoá chỉ có ký tự vô hình, sau khi làm sạch là rỗng.' },
        { goi: 'soiTuKhoa', vao: [null, 'abc'], ra: false }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: chuỗi (tiếng Anh, rất dễ đọc)', url: 'https://javascript.info/string', loai: 'bai' },
      { ten: 'MDN: String.prototype.normalize (NFC, NFD, NFKC, NFKD)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize', loai: 'doc' },
      { ten: 'MDN: các phương thức của String', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String', loai: 'doc' },
      { ten: 'MDN: Intl.Segmenter (đếm đúng emoji ghép)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter', loai: 'doc' },
      { ten: 'Unicode: báo cáo về các dạng chuẩn hoá (UAX #15, chuyên sâu)', url: 'https://unicode.org/reports/tr15/', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript string methods unicode normalize”', url: 'https://www.youtube.com/results?search_query=javascript+string+methods+unicode+normalize', loai: 'video' }
    ] }
  ]
};
