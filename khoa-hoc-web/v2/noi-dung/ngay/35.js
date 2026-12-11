'use strict';
const { ma } = require('../../cong-cu');

module.exports = {
  n: 35,
  muc_tieu: [
    'Đọc và viết biểu thức chính quy: neo, lớp ký tự, lượng từ, nhóm, tham chiếu ngược, cờ g/i/u',
    'Phân biệt “tìm trong chuỗi” (không neo) với “kiểm cả chuỗi” (có neo ^…$)',
    'Đọc trọn bộ kiểm số điện thoại của dự án; biết chỗ nào nên dùng vòng lặp thay cho regex',
    'Sinh mã tra cứu dễ đọc, đủ khó đoán: bảng chữ không gây nhầm và crypto.randomInt'
  ],
  hoc: [
    { k: 'p', t: 'Biểu thức chính quy (regular expression, gọi tắt **regex**) là một ngôn ngữ nhỏ để mô tả **hình dạng** của chuỗi: “đúng 6 ký tự, mỗi ký tự là chữ hoa hoặc chữ số”, “bắt đầu bằng 09 rồi tới 8 chữ số”. Dự án dùng regex ở hầu hết các cửa nhận dữ liệu: mã tra cứu, mã xác nhận, số điện thoại, địa chỉ IP, bộ lọc từ ngữ. Viết đúng thì nó là allow-list gọn nhất; viết lỏng một ký tự là cửa mở.' },

    { k: 'h', t: 'Những ký hiệu cần thuộc' },
    { k: 'bang', dau: ['Ký hiệu', 'Nghĩa', 'Ví dụ khớp'],
      dong: [
        ['`^` … `$`', 'Đầu chuỗi … cuối chuỗi (neo)', '`/^\\d{6}$/` khớp `482915`, không khớp `a482915`'],
        ['`\\d`, `\\s`, `\\w`', 'Một chữ số; một khoảng trắng; một chữ Latinh không dấu, số hoặc `_`', '`\\d` khớp `7`'],
        ['`[A-Z0-9]`', 'Một ký tự trong tập: A tới Z hoặc 0 tới 9', '`K`, `7`'],
        ['`[^0-9]`', 'Một ký tự **không** thuộc tập', '`a`, `-`'],
        ['`{6}`, `{1,3}`, `{5,}`', 'Đúng 6 lần; 1 tới 3 lần; từ 5 lần trở lên', '`\\d{1,3}` khớp `203`'],
        ['`+`, `*`, `?`', 'Một lần trở lên; không hoặc nhiều lần; có hoặc không', '`\\d+` khớp `42`'],
        ['`a|b`', 'Hoặc a hoặc b', '`090|091`'],
        ['`( )`, `(?: )`', 'Nhóm có ghi nhớ; nhóm chỉ để gom, không ghi nhớ', '`(\\d)`'],
        ['`\\1`', 'Lặp lại đúng thứ nhóm 1 vừa khớp', '`(\\d)\\1` khớp `55`, không khớp `56`'],
        ['`(?=…)`, `(?<!…)`', 'Nhìn trước: phía sau phải là …; nhìn lùi: phía trước không được là …', '`\\d(?=px)`'],
        ['Cờ `g`, `i`, `u`', 'Tìm mọi chỗ; không phân biệt hoa thường; hiểu Unicode', '`/abc/gi`']
      ] },
    { k: 'ma', ngon: 'js', t: ma`
      /^\d{6}$/.test('482915');                       // true: kiểm, trả true/false
      'Mã K7MX4P'.match(/[A-Z0-9]{6}/)[0];             // 'K7MX4P': lấy phần khớp
      /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec('::ffff:203.0.113.10')[1];   // '203.0.113.10': lấy nhóm 1
      '0938 271.645'.replace(/[\s.\-()]/g, '');       // '0938271645': thay mọi chỗ khớp (cờ g)
    ` },

    { k: 'h', t: 'Tìm hay kiểm: neo quyết định' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/routes/tracking.js: KIỂM cả chuỗi
      if (!/^[A-Z0-9]{6}$/.test(code)) { … trả lỗi 400 … }

      // src/components/Tracking/QRScanner.tsx: TÌM trong chữ quét được
      const CODE_PATTERN = /[A-Z0-9]{6}/;
      const match = decodedText.toUpperCase().match(CODE_PATTERN);
    ` },
    { k: 'ds', t: [
      'Máy chủ dùng `^…$`: cả chuỗi phải đúng 6 ký tự đó, không thừa một ký tự. `K7MX4P` qua; `K7MX4P9`, ` K7MX4P` hay `K7MX4P\'; DROP…` đều bị chặn trước khi chạm tới CSDL.',
      'Bộ quét mã QR cố ý **không** neo: thứ quét được có thể là cả một đường dẫn, nó chỉ cần tìm ra 6 ký tự liền nhau trong đó. Kết quả tìm được sau đó vẫn đi qua máy chủ, nơi regex có neo kiểm lại.',
      'Quên neo ở chỗ cần **kiểm** là lỗi hay gặp nhất: `/[A-Z0-9]{6}/.test(x)` trả `true` với **mọi** chuỗi có 6 ký tự hợp lệ nằm đâu đó bên trong, kể cả một chuỗi dài 10.000 ký tự.',
      'Regex kiểm **hình dạng**, không kiểm **sự tồn tại**: `/^[A-Z0-9]{6}$/` cho qua cả `000000`, mã mà bảng chữ của dự án không bao giờ sinh ra. Mã có thật hay không là việc của câu truy vấn CSDL.'
    ] },
    { k: 'luat', t: 'Allow-list, không deny-list. Regex có neo mô tả **chính xác cái được phép**: “6 ký tự trong tập này”. Đừng viết regex liệt kê cái bị cấm (“không có dấu nháy, không có dấu chấm phẩy…”): danh sách cái xấu không bao giờ đủ.' },

    { k: 'h', t: 'Đọc trọn bộ kiểm số điện thoại' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/security.js (bản trên trình duyệt ở src/utils/helpers.ts gần như giống hệt)
      export function normalizePhone(raw) {
        let digits = String(raw ?? '').replace(/[\s.\-()]/g, '');
        if (digits.startsWith('+84')) digits = '0' + digits.slice(3);
        else if (digits.startsWith('84') && digits.length >= 11) digits = '0' + digits.slice(2);
        return digits;
      }

      const VN_MOBILE_PREFIX = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;

      export function getPhoneError(raw) {
        const p = normalizePhone(raw);
        if (!p) return 'Vui lòng nhập số điện thoại';
        if (!/^\d+$/.test(p)) return 'Số điện thoại chỉ được chứa chữ số';
        if (p.length === 11) {
          if (!p.startsWith('02')) return 'Số 11 chữ số phải là số cố định bắt đầu bằng 02';
        } else if (p.length === 10) {
          if (!VN_MOBILE_PREFIX.test(p)) return 'Đầu số di động không tồn tại tại Việt Nam';
        } else {
          return 'Số điện thoại phải có 10 số (di động) hoặc 11 số (cố định 02xx)';
        }
        if (/(\d)\1{4,}/.test(p)) return 'Số có chuỗi chữ số lặp bất thường';
        if (hasSequentialRun(p, 8)) return 'Số theo dãy liên tiếp bất thường';
        return '';
      }
    ` },
    { k: 'so', t: [
      '**Chuẩn hoá trước, kiểm sau.** `[\\s.\\-()]` là tập “khoảng trắng, dấu chấm, gạch ngang, ngoặc”; cờ `g` xoá **mọi** chỗ. Bên trong `[ ]`, dấu chấm chỉ là dấu chấm, còn gạch ngang phải viết `\\-` để không bị hiểu là “từ … tới”. Rồi `+84` và `84` đầu số đổi về `0`. Nhờ vậy `(+84) 938-271-645` và `0938.271.645` thành cùng một chuỗi `0938271645`.',
      '`/^\\d+$/`: còn lại toàn chữ số. Có neo cả hai đầu.',
      'Độ dài 10 hay 11 kiểm bằng `.length`, không cần regex. Dễ đọc hơn và thông báo lỗi cụ thể hơn.',
      '`VN_MOBILE_PREFIX` chỉ neo `^` vì độ dài đã kiểm ở trên. `03[2-9]` là 032 tới 039; `05[25689]` là 052, 055, 056, 058, 059; `09\\d` là cả mười đầu 090 tới 099. Đây là **allow-list đầu số**: một số mười chữ số bắt đầu bằng `01` hay `04` bị chặn dù đúng độ dài.',
      '`(\\d)\\1{4,}`: một chữ số, rồi **chính chữ số đó** lặp lại từ 4 lần nữa trở lên, tức 5 chữ số giống nhau liền nhau. `0900000123` bị chặn.',
      '`hasSequentialRun(p, 8)` là **vòng lặp**, không phải regex: dò dãy tăng dần hay giảm dần dài từ 8 chữ số (con số lúc viết bài). Viết bằng regex thì phải liệt kê mọi dãy `01234567`, `12345678`… vừa dài vừa khó đọc. Biết lúc nào **không** dùng regex cũng là một kỹ năng.'
    ] },
    { k: 'p', t: 'Thử hai số: `0938 271 645` → chuẩn hoá thành `0938271645`, đầu `093` có trong danh sách, không có 5 chữ số lặp, không có dãy 8 số liên tiếp: **hợp lệ**. `0901234567` → đầu `090` hợp lệ, nhưng `01234567` là dãy tăng 8 chữ số: **bị từ chối**. Số rác kiểu đó là thứ người ta gõ cho xong ô nhập.' },
    { k: 'du-an', t: 'Hàm có **hai bản**: một trên trình duyệt (`src/utils/helpers.ts`, để báo lỗi ngay khi gõ) và một trên máy chủ (`server/src/lib/security.js`, lớp bảo vệ thật). Bản trên trình duyệt chỉ để trải nghiệm tốt hơn: kẻ phá gửi thẳng tới API thì không đi qua nó (luật 2). Cái giá của hai bản là phải giữ chúng **giống nhau**: sửa một bản mà quên bản kia thì trình duyệt báo “hợp lệ” còn máy chủ trả lỗi, hoặc ngược lại.' },

    { k: 'h', t: 'Chữ tiếng Việt và regex' },
    { k: 'ma', ngon: 'js', t: ma`
      /^\w+$/.test('Phuong');      // true
      /^\w+$/.test('Phường');      // false: ư và ờ không thuộc \w
      /^\p{L}+$/u.test('Phường');  // true: \p{L} là "mọi chữ cái của mọi ngôn ngữ", cần cờ u
    ` },
    { k: 'p', t: '`\\w` và ranh giới từ `\\b` chỉ hiểu chữ Latinh không dấu. Với tiếng Việt, dùng `\\p{L}` (một chữ cái bất kỳ) cùng cờ `u`. Bộ lọc từ ngữ của dự án tự dựng ranh giới từ bằng `(?:^|[^\\p{L}])` (đầu chuỗi, hoặc một ký tự không phải chữ cái) thay cho `\\b`, để một cụm từ không bị bắt nhầm khi nó chỉ là một phần của chữ khác.' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/security.js: dựng regex từ một cụm từ trong danh sách
      function escapeRegex(text) {
        return text.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
      }
      new RegExp(\`(?:^|[^\\p{L}])\${escapeRegex(phrase)}(?:[^\\p{L}]|$)\`, 'u');
    ` },
    { k: 'canh', t: '**Dựng regex từ dữ liệu thì phải thoát ký tự đặc biệt.** Một cụm từ có dấu chấm, như “v.v.”, đưa thẳng vào `new RegExp` thì dấu chấm thành “một ký tự bất kỳ” và khớp cả “vxvy”. Một cụm có dấu ngoặc lẻ thì `new RegExp` ném lỗi, có khi làm hỏng cả bộ lọc. `escapeRegex` đặt `\\` trước mọi ký tự có nghĩa đặc biệt (`$&` trong chuỗi thay thế là “phần vừa khớp”). Ngoài ra, khi viết `new RegExp` bằng chuỗi, mỗi `\\` của regex phải viết thành `\\\\` trong chuỗi.' },
    { k: 'meo', t: 'Regex có lượng từ lồng nhau kiểu `(a+)+$` có thể chạy **rất** lâu với một chuỗi dài cố ý soạn sẵn: máy thử hết mọi cách chia chuỗi trước khi chịu thua (gọi là ReDoS). Hai thói quen của dự án giúp tránh: cắt độ dài đầu vào trước khi soi (`sanitizeText` cắt theo `CONTENT_MAX_LENGTH`, [[28]]), và tách những phép kiểm phức tạp thành nhiều bước đơn giản hoặc vòng lặp như `hasSequentialRun`.' },

    { k: 'h', t: 'Sinh mã tra cứu: dễ đọc mà khó đoán' },
    { k: 'ma', ngon: 'js', t: ma`
      // server/src/lib/helpers.js
      const CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

      /** Sinh mã tra cứu 6 ký tự (bỏ 0/O, 1/I/L) */
      export function generateTrackingCode(len = 6) {
        let code = '';
        for (let i = 0; i < len; i++) code += CHARSET[crypto.randomInt(CHARSET.length)];
        return code;
      }
    ` },
    { k: 'ds', t: [
      '**Bảng chữ bỏ năm ký tự dễ nhầm**: số 0 với chữ O, số 1 với chữ I và chữ L. Người dân đọc mã qua điện thoại cho cán bộ, chép tay vào sổ, gõ lại từ biên nhận in: không còn cặp nào để nhầm. Còn lại 23 chữ cái và 8 chữ số (2 tới 9), tổng 31 ký tự.',
      '**Đủ khó đoán?** 6 ký tự, mỗi ký tự 31 khả năng: 31 mũ 6, khoảng 887 triệu mã. Đoán mò một mã có thật gần như không thể, cộng thêm trang tra cứu giới hạn số lần thử mỗi phút ([[61]], [[78]]).',
      '**`crypto.randomInt`, không phải `Math.random`.** `Math.random` sinh số đủ “trông ngẫu nhiên” cho trò chơi, nhưng không dành cho bảo mật: từ một loạt kết quả liên tiếp có thể suy ra trạng thái bên trong và đoán các số kế tiếp. Chú thích ở chỗ sinh mã PIN trong `submissions.js` ghi đúng lý do này. `crypto.randomInt(n)` lấy từ nguồn ngẫu nhiên của hệ điều hành và chia đều trên 0 tới n-1.',
      'Mã sinh ra có thể trùng một mã đã có (hiếm). Route gửi tin thử lại tối đa vài lần: sinh mã, hỏi CSDL `SELECT 1 … WHERE tracking_code=?`, trùng thì sinh mã khác.'
    ] },
    { k: 'p', t: 'Để ý: regex kiểm mã ở máy chủ là `[A-Z0-9]`, rộng hơn bảng chữ (`0`, `1`, `O`, `I`, `L` vẫn qua). Không sao: regex chỉ chặn những thứ **không thể là mã** trước khi hỏi CSDL. Viết khít theo bảng chữ thì có thể dùng dải trong lớp ký tự: `[A-HJKMNP-Z2-9]` (A tới H, J, K, M, N, P tới Z, 2 tới 9). Bài thực hành thứ ba viết đúng regex khít đó.' }
  ],
  lam: [
    { k: 'thu', id: '35t', loai: 'js',
      de: 'In ra **đúng sáu dòng**, mỗi dòng một phép thử regex:\n\n1. `true`: `/^[A-Z0-9]{6}$/` kiểm `\'K7MX4P\'`.\n2. `false`: cùng regex đó kiểm `\'K7MX4P9\'`.\n3. `K7MX4P`: **tìm** 6 ký tự `[A-Z0-9]` liền nhau trong `\'https://example.com/tra-cuu?ma=K7MX4P\'` (dùng `.match` rồi lấy `[0]`).\n4. `0938271645`: xoá khoảng trắng, dấu chấm, gạch ngang, ngoặc khỏi `\'(0938) 271.645\'`.\n5. `203.0.113.10`: lấy nhóm 1 của `/^::ffff:(\\d{1,3}(?:\\.\\d{1,3}){3})$/i` trên `\'::FFFF:203.0.113.10\'`.\n6. `true`: `/(\\d)\\1{4,}/` kiểm `\'0900000123\'`.',
      mau: ma`
        console.log(/[A-Z0-9]{6}/.test('K7MX4P'));
        console.log(/[A-Z0-9]{6}/.test('K7MX4P9'));
        console.log('(0938) 271.645'.replace(' ', ''));
      `,
      giai: ma`
        const MA = /^[A-Z0-9]{6}$/;
        console.log(MA.test('K7MX4P'));
        console.log(MA.test('K7MX4P9'));
        console.log('https://example.com/tra-cuu?ma=K7MX4P'.match(/[A-Z0-9]{6}/)[0]);
        console.log('(0938) 271.645'.replace(/[\s.\-()]/g, ''));
        console.log(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec('::FFFF:203.0.113.10')[1]);
        console.log(/(\d)\1{4,}/.test('0900000123'));
      `,
      giai_thich: 'Mã mẫu thiếu neo nên dòng 2 in `true`: `K7MX4P9` có 6 ký tự hợp lệ ở đầu là đủ. Dòng 3 cố ý **không** neo vì đang tìm trong một đường dẫn (phần chữ thường `https`, `example` không khớp lớp chữ hoa nên mã là chỗ đầu tiên khớp). `replace` với một **chuỗi** chỉ thay chỗ đầu tiên; muốn thay mọi chỗ phải dùng regex có cờ `g`. Dòng 5 khớp được `FFFF` viết hoa nhờ cờ `i`.',
      goi_y: ['Dòng 1, 2: thêm `^` và `$`.', 'Dòng 4: `.replace(/[\\s.\\-()]/g, \'\')`.', 'Dòng 5: `.exec(...)` trả mảng, nhóm 1 ở `[1]`.'],
      kiem: [{ log: 'true' }, { log: 'false' }, { log: 'K7MX4P' }, { log: '0938271645' }, { log: '203.0.113.10' }, { log_so: 6 }, { ma_co: '\\1' }, { khong_loi: true }] },
    { k: 'thu', id: '35t2', loai: 'js',
      de: 'Viết `kiemSo(raw)` theo luật của `getPhoneError`, nhưng trả về **mã lỗi ngắn** thay cho câu chữ (chuỗi rỗng là hợp lệ):\n\n1. Chuẩn hoá: xoá khoảng trắng, `.`, `-`, `(`, `)`; `+84` đầu số đổi thành `0`; `84` đầu số và dài từ 11 trở lên cũng đổi thành `0`.\n2. Rỗng → `\'trong\'`. Có ký tự không phải chữ số → `\'chu-so\'`.\n3. Dài 11 mà không bắt đầu bằng `02` → `\'co-dinh\'`. Dài 10 mà đầu số không thuộc danh sách di động → `\'dau-so\'`. Độ dài khác → `\'do-dai\'`.\n4. Có 5 chữ số giống nhau liền nhau → `\'lap\'`. Có dãy tăng hay giảm dài từ 8 (dùng `coDay` có sẵn) → `\'day\'`.\n\nDanh sách đầu số di động: 032 tới 039; 052, 055, 056, 058, 059; 070; 076 tới 079; 081 tới 089; 090 tới 099.',
      mau: ma`
        // Có sẵn: dò dãy tăng hoặc giảm dài từ minLen
        function coDay(s, minLen) {
          let tang = 1, giam = 1;
          for (let i = 1; i < s.length; i++) {
            const d = s.charCodeAt(i) - s.charCodeAt(i - 1);
            tang = d === 1 ? tang + 1 : 1;
            giam = d === -1 ? giam + 1 : 1;
            if (tang >= minLen || giam >= minLen) return true;
          }
          return false;
        }

        function kiemSo(raw) {
          if (!/^0\d{9}$/.test(raw)) return 'do-dai';
          return '';
        }

        console.log(kiemSo('0938 271 645'));
      `,
      giai: ma`
        // Có sẵn: dò dãy tăng hoặc giảm dài từ minLen
        function coDay(s, minLen) {
          let tang = 1, giam = 1;
          for (let i = 1; i < s.length; i++) {
            const d = s.charCodeAt(i) - s.charCodeAt(i - 1);
            tang = d === 1 ? tang + 1 : 1;
            giam = d === -1 ? giam + 1 : 1;
            if (tang >= minLen || giam >= minLen) return true;
          }
          return false;
        }

        const DAU_SO_DI_DONG = /^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\d)/;

        function chuanHoa(raw) {
          let s = String(raw ?? '').replace(/[\s.\-()]/g, '');
          if (s.startsWith('+84')) s = '0' + s.slice(3);
          else if (s.startsWith('84') && s.length >= 11) s = '0' + s.slice(2);
          return s;
        }

        function kiemSo(raw) {
          const p = chuanHoa(raw);
          if (!p) return 'trong';
          if (!/^\d+$/.test(p)) return 'chu-so';
          if (p.length === 11) {
            if (!p.startsWith('02')) return 'co-dinh';
          } else if (p.length === 10) {
            if (!DAU_SO_DI_DONG.test(p)) return 'dau-so';
          } else {
            return 'do-dai';
          }
          if (/(\d)\1{4,}/.test(p)) return 'lap';
          if (coDay(p, 8)) return 'day';
          return '';
        }

        console.log(kiemSo('0938 271 645'));
      `,
      giai_thich: 'Mã mẫu không chuẩn hoá, nên số viết có dấu cách (cách người ta hay viết nhất) bị coi là sai độ dài, và mọi số 10 chữ số bắt đầu bằng 0 đều qua, kể cả `0412345678` hay `0999990000`. Thứ tự kiểm quan trọng: chuẩn hoá xong mới kiểm, kiểm “toàn chữ số” trước khi xét độ dài để thông báo đúng lỗi. Lặp và dãy kiểm sau cùng, cho cả số di động và số cố định.',
      goi_y: ['Chuẩn hoá: `String(raw ?? \'\').replace(/[\\s.\\-()]/g, \'\')`, rồi xử lý `+84` và `84`.', 'Đầu số: `/^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\\d)/`.', 'Lặp: `/(\\d)\\1{4,}/`. Dãy: `coDay(p, 8)`.'],
      kiem: [
        { goi: 'kiemSo', vao: ['0938 271 645'], ra: '' },
        { goi: 'kiemSo', vao: ['(+84) 938-271-645'], ra: '', bao: 'Chuẩn hoá +84, ngoặc, gạch ngang.' },
        { goi: 'kiemSo', vao: ['84938271645'], ra: '', bao: '84 ở đầu, dài 11: đổi thành 0.' },
        { goi: 'kiemSo', vao: ['0901234567'], ra: 'day', bao: '01234567 là dãy tăng 8 chữ số.' },
        { goi: 'kiemSo', vao: ['0999990000'], ra: 'lap' },
        { goi: 'kiemSo', vao: ['0412345678'], ra: 'dau-so', bao: 'Đầu số 041 không có trong danh sách di động.' },
        { goi: 'kiemSo', vao: ['0938a71645'], ra: 'chu-so' },
        { goi: 'kiemSo', vao: ['093827164'], ra: 'do-dai' },
        { goi: 'kiemSo', vao: ['09382716451'], ra: 'co-dinh' },
        { goi: 'kiemSo', vao: ['028 3827 1645'], ra: '', bao: 'Số cố định 11 chữ số bắt đầu 02.' },
        { goi: 'kiemSo', vao: ['  '], ra: 'trong' },
        { goi: 'kiemSo', vao: [null], ra: 'trong' }
      ] },
    { k: 'thu', id: '35t3', loai: 'js',
      de: 'Viết ba hàm quanh mã tra cứu, dùng bảng chữ `BANG = \'ABCDEFGHJKMNPQRSTUVWXYZ23456789\'`:\n\n- `taoMa(doDai, ngauNhien)`: ghép `doDai` ký tự, mỗi ký tự là `BANG[ngauNhien(BANG.length)]`. (`ngauNhien(n)` trả số nguyên từ 0 tới n-1; ở máy chủ thật đó là `crypto.randomInt`.)\n- `laMaHopLe(s)`: `true` khi `s` gồm **đúng 6** ký tự **thuộc bảng chữ**. Viết bằng một regex có neo, dùng dải trong lớp ký tự.\n- `chuanHoaMaNhap(s)`: bỏ khoảng trắng và gạch ngang, đổi sang chữ hoa; nếu kết quả hợp lệ thì trả mã, không thì `null`.\n\nHàm `thuTaoMa` ở cuối dùng để chấm: giữ nguyên.',
      mau: ma`
        const BANG = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

        function taoMa(doDai, ngauNhien) {
          const chu = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
          let ma = '';
          for (let i = 0; i < doDai; i++) ma += chu[Math.floor(Math.random() * chu.length)];
          return ma;
        }

        function laMaHopLe(s) {
          return /[A-Z0-9]{6}/.test(s);
        }

        function chuanHoaMaNhap(s) {
          return laMaHopLe(s) ? s : null;
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thuTaoMa() {
          const day = [9, 28, 10, 20, 25, 12];
          const daThay = new Set();
          let i = 0;
          const ma = taoMa(6, (n) => { daThay.add(n); return day[i++ % day.length]; });
          return [ma, [...daThay]];
        }
        console.log(thuTaoMa());
      `,
      giai: ma`
        const BANG = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

        function taoMa(doDai, ngauNhien) {
          let ma = '';
          for (let i = 0; i < doDai; i++) ma += BANG[ngauNhien(BANG.length)];
          return ma;
        }

        function laMaHopLe(s) {
          return /^[A-HJKMNP-Z2-9]{6}$/.test(s);
        }

        function chuanHoaMaNhap(s) {
          const ma = String(s ?? '').replace(/[\s-]/g, '').toUpperCase();
          return laMaHopLe(ma) ? ma : null;
        }

        // --- Dùng để chấm, giữ nguyên ---
        function thuTaoMa() {
          const day = [9, 28, 10, 20, 25, 12];
          const daThay = new Set();
          let i = 0;
          const ma = taoMa(6, (n) => { daThay.add(n); return day[i++ % day.length]; });
          return [ma, [...daThay]];
        }
        console.log(thuTaoMa());
      `,
      giai_thich: 'Mã mẫu có ba lỗi: dùng `Math.random` (đoán được) thay cho nguồn ngẫu nhiên được truyền vào; dùng bảng 36 ký tự có cả `0`, `O`, `1`, `I`, `L`; và regex không neo, không khít. `[A-HJKMNP-Z2-9]` đọc là: A tới H, J, K, M, N, P tới Z, 2 tới 9. Đúng 31 ký tự của bảng. Hàm `thuTaoMa` kiểm thêm một điều: `ngauNhien` phải được gọi với `31`, độ dài thật của bảng, chứ không phải 36.',
      goi_y: ['`taoMa`: `ma += BANG[ngauNhien(BANG.length)]` trong vòng lặp.', 'Regex: `/^[A-HJKMNP-Z2-9]{6}$/`.', 'Chuẩn hoá: `String(s ?? \'\').replace(/[\\s-]/g, \'\').toUpperCase()`.'],
      kiem: [
        { goi: 'thuTaoMa', vao: [], ra: ['K7MX4P', [31]], bao: 'Dùng ngauNhien được truyền vào, với độ dài bảng chữ (31).' },
        { goi: 'laMaHopLe', vao: ['K7MX4P'], ra: true },
        { goi: 'laMaHopLe', vao: ['K7MX4O'], ra: false, bao: 'Chữ O không có trong bảng chữ.' },
        { goi: 'laMaHopLe', vao: ['K1MX4P'], ra: false, bao: 'Số 1 không có trong bảng chữ.' },
        { goi: 'laMaHopLe', vao: ['XK7MX4P'], ra: false, bao: 'Phải đúng 6 ký tự: cần neo ^ và $.' },
        { goi: 'laMaHopLe', vao: ['k7mx4p'], ra: false },
        { goi: 'chuanHoaMaNhap', vao: [' k7m-x4p '], ra: 'K7MX4P' },
        { goi: 'chuanHoaMaNhap', vao: ['K7MX40'], ra: null },
        { goi: 'chuanHoaMaNhap', vao: [null], ra: null }
      ] },
    { k: 'may', tieu: 'Regex trong dự án', buoc: [
      'Liệt kê các phép kiểm bằng regex ở route: `grep -rn "\\.test(" server/src/routes | head -30`. Chỗ nào có `^…$`, chỗ nào không? Chỗ không neo có lý do không?',
      'So hai bản danh sách đầu số: `grep -rn "VN_MOBILE_PREFIX =" server/src src`. Có giống nhau từng ký tự không?',
      'Mở `src/utils/helpers.ts`, đọc chú thích phía trên `getPhoneError` (nó nói dãy liên tiếp dài bao nhiêu thì bị chặn), rồi đọc con số thật truyền vào `hasSequentialRun` ngay bên dưới. Chú thích và mã có khớp không? Khi lệch, **mã** mới là sự thật.',
      'Mở regex101.com, chọn “ECMAScript (JavaScript)”, dán `^(03[2-9]|05[25689]|070|07[6-9]|08[1-9]|09\\d)` và thử vài số. Khung bên phải giải thích từng mảnh.'
    ] },
    { k: 'tu-luan', id: '35-dau-so', de: 'Danh sách đầu số di động là một allow-list viết cứng trong mã. (1) So với chỉ kiểm “10 chữ số, bắt đầu bằng 0”, nó chặn được gì thêm, và cái giá là gì? (2) Một ngày nhà mạng cấp đầu số mới mà dự án chưa cập nhật: người dân có số đó gặp gì? Đó là thất bại kiểu “an toàn” hay “mở cửa”? (3) Muốn thêm một đầu số, phải sửa những chỗ nào để không lệch?',
      goi_y: 'Đạt khi nêu: (1) chặn được số bịa kiểu `0412345678`, `0111111111` mà vẫn đúng độ dài; cái giá là phải theo dõi khi nhà mạng đổi đầu số. (2) Người có đầu số mới bị báo “đầu số không tồn tại”, không xác minh được số. Hệ thống từ chối thay vì cho qua: đó là thất bại kiểu an toàn (fail-safe, luật 1), nhưng có người thật bị chặn oan, nên cần thông báo rõ và cập nhật sớm; trong lúc chờ, người đó còn những đường khác như gửi ẩn danh hoặc tới trụ sở. (3) Cả **hai** bản hàm: `src/utils/helpers.ts` và `server/src/lib/security.js`, kèm test cho đầu số mới. Điểm cộng: đề xuất một test so hai bản danh sách để chúng không bao giờ lệch.' }
  ],
  kiem: [
    { id: '35a', hoi: '`/^[A-Z0-9]{6}$/` khớp chuỗi nào?', chon: ['`K7MX4P`', '`k7mx4p`', '`K7MX4P9`', '` K7MX4P`'], dung: 0, giai: 'Đúng 6 ký tự chữ hoa hoặc số, không thừa gì.' },
    { id: '35b', hoi: 'Bỏ `^` và `$` khỏi regex kiểm mã thì sao?', chon: ['Regex chạy nhanh hơn, không khác gì', 'Regex báo lỗi cú pháp', 'Nó khớp **mọi** chuỗi có 6 ký tự hợp lệ nằm đâu đó bên trong, kể cả chuỗi rất dài có ký tự lạ', 'Chỉ khớp chữ thường'], dung: 2, giai: 'Kiểm thì neo; tìm thì không neo.' },
    { id: '35c', hoi: '`(\\d)\\1{4,}` nghĩa là gì?', chon: ['Từ 4 chữ số bất kỳ trở lên', 'Một chữ số, rồi chính chữ số đó lặp thêm từ 4 lần: 5 chữ số giống nhau liền nhau', 'Chữ số 1 lặp 4 lần', 'Dãy tăng dần 5 chữ số'], dung: 1, giai: '`\\1` lặp lại đúng thứ nhóm 1 vừa khớp.' },
    { id: '35d', hoi: 'Vì sao bảng chữ mã tra cứu bỏ `0`, `O`, `1`, `I`, `L`?', chon: ['Để mã ngắn hơn', 'Vì CSDL không lưu được', 'Để khó đoán hơn', 'Vì chúng dễ đọc nhầm khi đọc qua điện thoại, chép tay hay gõ lại từ biên nhận'], dung: 3, giai: 'Mã dành cho người đọc, không chỉ cho máy.' },
    { id: '35e', hoi: 'Vì sao sinh mã bằng `crypto.randomInt` mà không bằng `Math.random`?', chon: ['`Math.random` chậm hơn', '`Math.random` không có trên Node', 'Không khác gì', '`Math.random` không dành cho bảo mật: từ các kết quả trước có thể suy ra trạng thái và đoán các mã kế tiếp'], dung: 3, giai: 'Mã tra cứu và mã PIN phải không đoán được.' },
    { id: '35f', hoi: 'Vì sao phải `escapeRegex` khi dựng regex từ một cụm từ trong danh sách?', chon: ['Ký tự như `.`, `(`, `+` có nghĩa đặc biệt trong regex: không thoát thì khớp sai hoặc `new RegExp` ném lỗi', 'Để regex chạy nhanh hơn', 'Để không phân biệt hoa thường', 'Để hỗ trợ tiếng Việt'], dung: 0, giai: '“v.v.” không thoát thì khớp cả “vxvy”.' },
    { id: '35g', hoi: '`/^\\w+$/.test(\'Phường\')` trả gì, vì sao?', chon: ['`true`, vì \\w là mọi chữ cái', 'Báo lỗi', '`false`, vì `\\w` chỉ gồm chữ Latinh không dấu, số và `_`; dùng `\\p{L}` với cờ `u`', '`true` nếu bật cờ i'], dung: 2, giai: 'Tiếng Việt cần `\\p{L}` và cờ `u`.' },
    { id: '35h', hoi: 'Trình duyệt đã kiểm số điện thoại rồi. Máy chủ có cần kiểm lại?', chon: ['Không, kiểm hai lần là thừa', 'Có: ai cũng gửi thẳng tới API được, bỏ qua trình duyệt; kiểm ở trình duyệt chỉ để báo lỗi sớm cho dễ chịu', 'Chỉ khi người dùng dùng điện thoại', 'Chỉ cần kiểm độ dài'], dung: 1, giai: 'Luật 2: kiểm ở backend, luôn luôn.' }
  ],
  them: [
    { k: 'thu', id: '35u', loai: 'js', cao: true,
      de: 'Thử thách (bài luyện tập, dự án không có hàm này): nội dung người dân gõ đôi khi chứa số điện thoại, của họ hoặc của người khác. Viết `cheSoTrongVanBan(vanBan)` thay mọi số điện thoại di động trong văn bản bằng dạng đã che: 3 chữ số đầu + `****` + 3 chữ số cuối, tính trên số **đã chuẩn hoá** (dạng như `maskPhone` trong `server/src/lib/crypto.js`).\n\n- Một số điện thoại: bắt đầu bằng `0` hoặc `+84`, rồi đúng 9 chữ số nữa; giữa các chữ số có thể có **một** khoảng trắng, dấu chấm hoặc gạch ngang.\n- Không được che nhầm: số đứng ngay sau hay ngay trước một chữ số khác (một dãy số dài hơn) **không** phải số điện thoại. `+84` đổi thành `0` trước khi che.\n- Các con số khác (năm, dung tích xe, mã tra cứu) giữ nguyên.\n\nVí dụ: `Gọi 0938 271 645 nhé` thành `Gọi 093****645 nhé`.',
      mau: ma`
        function cheSoTrongVanBan(vanBan) {
          return vanBan.replace(/0\d{9}/g, (so) => so.slice(0, 3) + '****' + so.slice(-3));
        }

        console.log(cheSoTrongVanBan('Gọi 0938 271 645 nhé'));
      `,
      giai: ma`
        const SO_DT = /(?<![\d+])(?:\+84|0)(?:[\s.\-]?\d){9}(?!\d)/g;

        function cheSoTrongVanBan(vanBan) {
          return String(vanBan ?? '').replace(SO_DT, (khop) => {
            let so = khop.replace(/[\s.\-]/g, '');
            if (so.startsWith('+84')) so = '0' + so.slice(3);
            return so.slice(0, 3) + '****' + so.slice(-3);
          });
        }

        console.log(cheSoTrongVanBan('Gọi 0938 271 645 nhé'));
      `,
      giai_thich: 'Mã mẫu chỉ nhận số viết liền, nên số viết có dấu cách hay dấu chấm (cách người ta hay viết nhất) lọt qua nguyên vẹn. Nó còn che nhầm 10 chữ số ở giữa một dãy số dài hơn. Regex lời giải: `(?<![\\d+])` không có chữ số hay dấu `+` ngay trước; `(?:\\+84|0)` phần đầu; `(?:[\\s.\\-]?\\d){9}` chín lần “có thể một dấu ngăn, rồi một chữ số”; `(?!\\d)` không có chữ số ngay sau. Dấu chấm cuối câu không bị nuốt vì mỗi dấu ngăn phải có chữ số theo sau. Nhắc lại: che khi **hiển thị** là một lớp phụ; dữ liệu gốc vẫn cần mã hoá khi lưu ([[77]]).',
      goi_y: ['Một số: `(?:\\+84|0)(?:[\\s.\\-]?\\d){9}`.', 'Chặn dãy dài hơn: `(?<![\\d+])` ở đầu, `(?!\\d)` ở cuối.', 'Trong hàm thay thế: xoá dấu ngăn, đổi `+84` thành `0`, rồi `so.slice(0, 3) + \'****\' + so.slice(-3)`.'],
      kiem: [
        { goi: 'cheSoTrongVanBan', vao: ['Gọi 0938 271 645 hoặc 0938.271.645'], ra: 'Gọi 093****645 hoặc 093****645' },
        { goi: 'cheSoTrongVanBan', vao: ['Số +84 938 271 645 nhé'], ra: 'Số 093****645 nhé', bao: '+84 đổi thành 0 trước khi che.' },
        { goi: 'cheSoTrongVanBan', vao: ['Số 0938-271-645.'], ra: 'Số 093****645.', bao: 'Dấu chấm cuối câu giữ nguyên.' },
        { goi: 'cheSoTrongVanBan', vao: ['Hai số: 0938271645,0912345678'], ra: 'Hai số: 093****645,091****678' },
        { goi: 'cheSoTrongVanBan', vao: ['Xe 110 cc, năm 2026, mã K7MX4P'], ra: 'Xe 110 cc, năm 2026, mã K7MX4P', bao: 'Không che những con số không phải số điện thoại.' },
        { goi: 'cheSoTrongVanBan', vao: ['STK 01234567890123'], ra: 'STK 01234567890123', bao: 'Dãy số dài hơn không phải số điện thoại.' }
      ] },
    { k: 'lien-ket', t: [
      { ten: 'javascript.info: biểu thức chính quy (cả chương)', url: 'https://javascript.info/regular-expressions', loai: 'bai' },
      { ten: 'MDN: hướng dẫn biểu thức chính quy (tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions', loai: 'doc' },
      { ten: 'regex101: thử regex, giải thích từng mảnh', url: 'https://regex101.com/', loai: 'cong-cu' },
      { ten: 'OWASP: ReDoS, regex làm treo máy (tiếng Anh)', url: 'https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS', loai: 'doc' },
      { ten: 'Tìm video: “JavaScript regular expressions tutorial”', url: 'https://www.youtube.com/results?search_query=javascript+regular+expressions+tutorial', loai: 'video' }
    ] }
  ]
};
