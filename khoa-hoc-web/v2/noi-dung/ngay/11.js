'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 11,
  muc_tieu: [
    'Chạy một tệp JavaScript bằng Node, biết dừng một chương trình đang chạy và hiểu mã thoát',
    'Dùng npm: `package.json`, `npm install`, `node_modules`, `package-lock.json`, `npm run`',
    'Đọc một thông báo lỗi theo thứ tự: loại lỗi, lời nhắn, tệp:dòng:cột; nhận ra các lỗi hay gặp',
    'Hiểu vì sao có những lỗi là hệ thống **cố ý** dừng lại để bảo vệ bạn'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua bạn đi lại trong cây thư mục. Hôm nay bạn **chạy** thứ gì đó, cài thư viện người khác viết, và quan trọng nhất: đọc thông báo lỗi mà không hoảng. Lập trình viên giỏi không phải người ít gặp lỗi, mà là người đọc lỗi nhanh.' },
    { k: 'h', t: 'Chạy một chương trình' },
    { k: 'p', t: '`node chao.js` bảo Node đọc tệp `chao.js`, chạy từ trên xuống, xong thì thoát và trả lại dấu nhắc. Một **máy chủ** thì khác: nó mở cổng rồi **chờ** yêu cầu mãi, nên dấu nhắc không quay lại. Muốn dừng, bấm **Ctrl+C**.' },
    { k: 'p', t: 'Mỗi chương trình khi thoát để lại một con số gọi là **mã thoát** (exit code): `0` là thành công, khác `0` là có lỗi. Dấu `&&` ở [[10]] dựa vào con số này: `cd server && npm test` chỉ chạy test nếu `cd` thành công. Trên máy thật, gõ `echo $?` ngay sau một lệnh để xem mã thoát của nó.' },
    { k: 'h', t: 'npm: không phải tự viết mọi thứ' },
    { k: 'p', t: 'Máy chủ của dự án không tự viết phần nhận HTTP, phần ký thẻ đăng nhập hay phần nói chuyện với MySQL. Nó dùng **gói** (package) có sẵn: Express, jsonwebtoken, mysql2… Danh sách các gói cần dùng nằm trong tệp `package.json`, “tờ khai” của dự án:' },
    { k: 'ma', ngon: 'json', ten: 'server/package.json (rút gọn)', t: ma`
      {
        "name": "hop-thu-an-ninh-so-server",
        "type": "module",
        "scripts": {
          "dev": "node --watch src/index.js",
          "start": "node src/index.js",
          "test": "node --test tests/*.test.js"
        },
        "engines": { "node": ">=20" },
        "dependencies": {
          "bcryptjs": "^3.0.3",
          "express": "^4.19.2",
          "express-rate-limit": "^7.4.0",
          "helmet": "^8.2.0",
          "jsonwebtoken": "^9.0.3",
          "mysql2": "^3.11.0"
        }
      }
    ` },
    { k: 'ds', t: [
      '`scripts`: các lệnh đặt tên sẵn. `npm run dev` chạy đúng lệnh `node --watch src/index.js` (`--watch` tự khởi động lại máy chủ mỗi khi bạn lưu tệp). Riêng `test` và `start` gọi tắt được: `npm test`.',
      '`dependencies`: gói cần dùng và **khoảng phiên bản** chấp nhận. `^4.19.2` nghĩa là “từ 4.19.2 trở lên nhưng vẫn là 4.x”, đúng kiểu số phiên bản ở [[9]].'
    ] },
    { k: 'bang', dau: ['Tệp / thư mục', 'Là gì', 'Đưa lên Git?'],
      dong: [
        ['`package.json`', 'Tờ khai: tên, các lệnh, các gói cần', 'Có'],
        ['`package-lock.json`', 'Ghi **chính xác** phiên bản từng gói đã cài, kể cả gói con của gói con, để máy nào cài cũng ra giống hệt', 'Có'],
        ['`node_modules/`', 'Mã thật của mọi gói đã tải, thường hàng chục nghìn tệp', '**Không**: ai cũng tải lại được bằng `npm install`']
      ] },
    { k: 'ma', ngon: 'sh', ten: 'các lệnh npm hay dùng', t: ma`
      npm install            # đọc package.json, tải mọi gói về node_modules/
      npm install express    # thêm một gói mới vào dependencies
      npm run dev            # chạy lệnh "dev" ghi trong scripts
      npm test               # tên tắt của npm run test
      npm ci                 # cài đúng như package-lock.json ghi, dùng trên máy chủ
    ` },
    { k: 'canh', t: 'Mỗi gói là **mã của người khác chạy với quyền của bạn**, và một số gói còn tự chạy lệnh ngay lúc cài. Kẻ gian hay đăng gói có tên gần giống gói nổi tiếng (như `expresss` thừa một chữ s) để chờ người gõ nhầm. Trước khi cài: gõ đúng từng chữ, xem trang của gói trên `npmjs.com` có nhiều lượt tải và được cập nhật không. Lệnh `npm audit` liệt kê các gói đã cài có lỗ hổng đã biết.' },
    { k: 'du-an', t: 'Dự án có hai nơi chạy npm. Ở **gốc dự án**: `npm run dev` mở giao diện ở cổng 3000, `npm run build` kiểm kiểu TypeScript rồi đóng gói. Trong **thư mục `server`**: `npm test` chạy toàn bộ bài kiểm thử (không cần MySQL), `npm run dev` mở máy chủ ở cổng 4000. Vì vậy `CLAUDE.md` ghi `cd server && npm test`: chạy `npm test` ở gốc dự án là sai chỗ.' },
    { k: 'h', t: 'Đọc thông báo lỗi' },
    { k: 'ma', ngon: 'text', ten: 'một lỗi Node điển hình', t: ma`
      /home/ban/hoc-web/gui.js:3
      console.log(noiDug.length);
                  ^

      ReferenceError: noiDug is not defined
          at Object.<anonymous> (/home/ban/hoc-web/gui.js:3:13)
          at Module._compile (node:internal/modules/cjs/loader:1546:14)
          at Module.load (node:internal/modules/cjs/loader:1317:32)

      Node.js v22.11.0
    ` },
    { k: 'so', t: [
      'Tìm dòng có **tên lỗi** và **lời nhắn**: `ReferenceError: noiDug is not defined`, tức “tên `noiDug` chưa được khai báo”.',
      'Trong các dòng `at …` (gọi là **vết ngăn xếp**, stack trace), tìm dòng **đầu tiên trỏ vào tệp của bạn**. Bỏ qua các dòng `node:internal`: đó là ruột của Node, gần như không bao giờ là chỗ sai.',
      '`gui.js:3:13` nghĩa là tệp `gui.js`, **dòng 3, cột 13**. Mở đúng chỗ đó. Ở đây là gõ nhầm `noiDug` thay cho `noiDung`.',
      'Chưa hiểu lời nhắn thì chép nguyên văn đi tìm. Gần như chắc chắn đã có người gặp trước bạn.'
    ] },
    { k: 'bang', dau: ['Lời nhắn', 'Thường do', 'Làm gì'],
      dong: [
        ['`command not found`', 'Chưa cài, hoặc PATH chưa nhận', 'Mở lại cửa sổ dòng lệnh ([[9]])'],
        ['`ENOENT: no such file or directory`', 'Sai đường dẫn, hoặc đứng sai thư mục', '`pwd`, `ls` ([[10]])'],
        ['`Cannot find module \'express\'`', 'Chưa `npm install`, hoặc đứng sai thư mục', 'Vào đúng thư mục có `package.json` rồi `npm install`'],
        ['`EADDRINUSE: address already in use :::4000`', 'Cổng 4000 đã có chương trình khác giữ, thường là chính máy chủ chạy lần trước chưa tắt', 'Tìm cửa sổ cũ, bấm Ctrl+C ([[3]])'],
        ['`SyntaxError: Unexpected token`', 'Viết sai cú pháp: thiếu ngoặc, thừa dấu phẩy', 'Xem kỹ dòng được chỉ và dòng ngay trên nó'],
        ['`ReferenceError: … is not defined`', 'Dùng tên chưa khai báo, hoặc gõ nhầm tên', 'So từng chữ với chỗ khai báo'],
        ['`TypeError: Cannot read properties of undefined`', 'Lấy thuộc tính của một thứ không tồn tại', 'In thứ đứng trước dấu chấm ra xem nó là gì']
      ] },
    { k: 'h', t: 'Lỗi cố ý: hệ thống từ chối chạy để bảo vệ bạn' },
    { k: 'p', t: 'Chạy máy chủ của dự án mà chưa có tệp `.env`, bạn sẽ thấy nó dừng ngay với một lỗi bắt đầu bằng `THIẾU JWT_SECRET.` Đây không phải lỗi cần “sửa cho chạy”. Trước đây mã từng có một giá trị dự phòng: thiếu biến thì dùng một chuỗi ghi sẵn trong mã nguồn. Máy chủ vẫn chạy ngon lành, nhưng ai đọc được mã nguồn cũng tự ký được thẻ quản trị. Bây giờ thiếu khoá là máy chủ **không khởi động**, và lời nhắn chỉ luôn cách tạo khoá.' },
    { k: 'luat', t: '**Fail-safe, không fail-open.** Thiếu cấu hình → từ chối phục vụ, không âm thầm chạy chế độ yếu. `JWT_SECRET`/`ENCRYPTION_KEY`/`HASH_PEPPER` thiếu là server không khởi động — cố ý, đừng “sửa” nó.' }
  ],
  lam: [
    { k: 'thu', id: '11t', loai: 'shell',
      de: 'Tạo một dự án Node nhỏ bằng npm trên máy tập:\n\n1. Tạo thư mục `may-chu-nho` rồi đi vào đó.\n2. `npm init -y` để tạo `package.json`.\n3. Cài gói Express: `npm install express`.\n4. Xem lại `package.json` bằng `cat`: Express đã nằm trong `dependencies` chưa? Gõ `ls` để thấy thư mục `node_modules`.\n5. Gõ `npm run` để liệt kê các lệnh có sẵn, rồi `npm test`.',
      mau: '',
      giai: ma`
        mkdir may-chu-nho
        cd may-chu-nho
        npm init -y
        npm install express
        cat package.json
        ls
        npm run
        npm test
      `,
      goi_y: ['`npm init -y` trả lời “có” cho mọi câu hỏi và ghi ra `package.json`.', '`npm install express` (hoặc viết tắt `npm i express`).', 'Phải đứng **trong** `may-chu-nho` khi chạy npm, vì npm tìm `package.json` ở thư mục hiện tại.'],
      kiem: [{ tep: '~/may-chu-nho/package.json', co_chu: '"express"' }, { thu_muc: '~/may-chu-nho/node_modules' }, { lenh_da_go: 'npm init' }, { lenh_da_go: 'npm i', ten: 'Đã cài gói bằng npm install' }, { lenh_da_go: 'npm test' }, { cwd: '~/may-chu-nho' }] },
    { k: 'thu', id: '11t2', loai: 'js',
      de: 'Mã mẫu có **hai** lỗi. Bấm Chạy, đọc thông báo lỗi, sửa lỗi thứ nhất, chạy lại, đọc lỗi thứ hai, sửa tiếp. Khi xong, chương trình in ra độ dài nội dung và loại tin viết hoa, không còn lỗi nào.\n\nĐừng xoá dòng nào: mỗi lỗi chỉ cần sửa đúng một tên.',
      mau: ma`
        const noiDung = 'Đèn đường hẻm 12 bị hỏng';
        const thu = { loai: 'phan-anh', noi_dung: noiDung };
        console.log(noiDug.length);
        console.log(thu.loai_tin.toUpperCase());
      `,
      giai: ma`
        const noiDung = 'Đèn đường hẻm 12 bị hỏng';
        const thu = { loai: 'phan-anh', noi_dung: noiDung };
        console.log(noiDung.length);
        console.log(thu.loai.toUpperCase());
      `,
      giai_thich: 'Lỗi 1 là `ReferenceError`: tên `noiDug` gõ thiếu chữ n. Lỗi 2 là `TypeError: Cannot read properties of undefined (reading \'toUpperCase\')`: đối tượng `thu` không có thuộc tính `loai_tin`, nên `thu.loai_tin` là `undefined`, và không ai viết hoa được `undefined`. Tên đúng là `loai`. Kết quả: `24` và `PHAN-ANH`.',
      goi_y: ['Lỗi đầu: so tên ở dòng 3 với tên đã khai báo ở dòng 1, từng chữ một.', 'Lỗi sau: đối tượng `thu` có những thuộc tính nào? Xem dòng 2.', 'Khi bí, in thứ đứng trước dấu chấm ra xem: `console.log(thu.loai_tin)`.'],
      kiem: [{ khong_loi: true }, { log: '24' }, { log: 'PHAN-ANH' }, { log_so: 2 }] },
    { k: 'may', tieu: 'npm và lỗi trên máy thật', buoc: [
      'Trong thư mục `hoc-web`: tạo thư mục `ngay-11`, vào đó, gõ `npm init -y` rồi `npm install express`.',
      'Mở thư mục đó trong VS Code (`code .`). Xem `package.json`, `package-lock.json` và thư mục `node_modules`. Mở `node_modules` ra: có bao nhiêu thư mục con, dù bạn chỉ cài **một** gói?',
      'Xoá hẳn thư mục `node_modules` (`rm -r node_modules`), rồi gõ `npm install`. Nó quay lại y nguyên: đó là lý do không cần đưa nó lên Git.',
      'Cố ý gây lỗi: gõ `node khong-co.js`. Đọc thông báo: loại lỗi gì, lời nhắn nói gì? Ghi vào ô ghi chép.',
      'Gõ `npm audit` và đọc kết quả.'
    ] },
    { k: 'tu-luan', id: '11-fail-safe', de: 'Bạn chạy máy chủ của dự án trên máy mình, nó dừng ngay và báo thiếu `ENCRYPTION_KEY`. Một bạn trong nhóm gợi ý: “Xoá đoạn kiểm đó đi, hoặc đặt tạm một giá trị mặc định trong mã cho chạy được đã.” Bạn trả lời thế nào? Cách làm đúng là gì?',
      goi_y: 'Ý đúng: không được, đây là cố ý (luật fail-safe, không fail-open); giá trị mặc định nằm trong mã nguồn thì ai đọc mã cũng biết, danh tính người tố giác “được mã hoá” bằng khoá công khai coi như không mã hoá; máy chủ chạy ở chế độ yếu mà không ai hay mới là nguy hiểm. Cách đúng: chép .env.example thành .env, tạo khoá ngẫu nhiên đúng định dạng bằng công cụ dự án chỉ dẫn, không đưa .env lên Git. Thêm điểm nếu nhắc tình huống JWT_SECRET dự phòng trước đây.' }
  ],
  kiem: [
    { id: '11a', hoi: 'Thứ nào **không** nên đưa lên Git?', chon: ['`package.json`', '`node_modules/`', '`package-lock.json`', '`src/App.tsx`'], dung: 1, giai: '`node_modules/` có hàng chục nghìn tệp và ai cũng tải lại được bằng `npm install`, dựa vào `package.json` và `package-lock.json`.' },
    { id: '11b', hoi: 'Chạy máy chủ thì gặp `Error: Cannot find module \'express\'`. Nguyên nhân thường gặp nhất?', chon: ['Express đã ngừng phát triển', 'Máy hết bộ nhớ', 'Mạng bị chặn cổng 4000', 'Chưa chạy `npm install`, hoặc đang đứng sai thư mục'], dung: 3, giai: 'Node tìm gói trong `node_modules` cạnh `package.json`. Chưa cài, hoặc chạy từ thư mục khác, là không thấy.' },
    { id: '11c', hoi: 'Mã thoát (exit code) `0` nghĩa là gì?', chon: ['Chương trình chạy thành công', 'Chương trình bị lỗi số 0', 'Chương trình chưa chạy', 'Chương trình đang chờ nhập'], dung: 0, giai: '0 là thành công, khác 0 là có lỗi. `&&` chỉ chạy lệnh tiếp theo khi lệnh trước trả 0.' },
    { id: '11d', hoi: 'Gõ `npm run dev` trong thư mục `server` thì gặp `EADDRINUSE: address already in use :::4000`. Chuyện gì đang xảy ra?', chon: ['Thiếu gói express', 'Tệp index.js bị lỗi cú pháp', 'Cổng 4000 đã có chương trình khác giữ, thường là máy chủ chạy lần trước chưa tắt', 'Máy chủ thiếu JWT_SECRET'], dung: 2, giai: 'Mỗi cổng chỉ một chương trình giữ được tại một lúc. Tìm cửa sổ dòng lệnh cũ còn đang chạy máy chủ và bấm Ctrl+C.' }
  ],
  them: [
    { k: 'thu', id: '11u', loai: 'js', cao: true,
      de: 'Thử thách: viết mã **tự đọc** một vết lỗi như bạn đọc bằng mắt. Từ chuỗi `vet`, in ra năm dòng: loại lỗi, lời nhắn, đường dẫn tệp, số dòng, số cột (lấy từ dòng `at` **đầu tiên**).\n\nCác bước gợi ý: cắt `vet` theo xuống dòng `\'\\n\'`; dòng đầu cắt theo `\': \'` cho loại lỗi và lời nhắn; ở dòng thứ hai, lấy phần nằm giữa `(` và `)` bằng `indexOf` và `slice`, rồi cắt phần đó theo dấu `:`.',
      mau: ma`
        const vet = 'ReferenceError: noiDug is not defined\n    at Object.<anonymous> (/home/ban/hoc-web/gui.js:3:13)\n    at Module._compile (node:internal/modules/cjs/loader:1546:14)';
        // in năm dòng
      `,
      giai: ma`
        const vet = 'ReferenceError: noiDug is not defined\n    at Object.<anonymous> (/home/ban/hoc-web/gui.js:3:13)\n    at Module._compile (node:internal/modules/cjs/loader:1546:14)';
        const dong = vet.split('\n');
        const dau = dong[0].split(': ');
        console.log(dau[0]);
        console.log(dau[1]);
        const viTri = dong[1].slice(dong[1].indexOf('(') + 1, dong[1].indexOf(')'));
        const manh = viTri.split(':');
        console.log(manh[0]);
        console.log(manh[1]);
        console.log(manh[2]);
      `,
      giai_thich: '`indexOf(\'(\')` cho vị trí của dấu mở ngoặc; `+ 1` để bỏ chính dấu đó; `slice(a, b)` lấy đoạn từ a tới trước b. Kết quả `/home/ban/hoc-web/gui.js:3:13` cắt theo `:` thành ba mảnh. (Trên Windows đường dẫn có `C:` nên cách cắt này sẽ hỏng; mã thật dùng biểu thức chính quy, bạn sẽ gặp ở [[35]].)',
      goi_y: ['`const dong = vet.split(\'\\n\');` rồi `dong[0].split(\': \')`.', '`dong[1].indexOf(\'(\')` và `dong[1].indexOf(\')\')` cho hai vị trí; `slice` lấy đoạn giữa.', 'Đoạn giữa là `/home/ban/hoc-web/gui.js:3:13`; `split(\':\')` cho ba mảnh.'],
      kiem: [{ log: 'ReferenceError' }, { log: 'noiDug is not defined' }, { log: '/home/ban/hoc-web/gui.js' }, { log: '3' }, { log: '13' }, { log_so: 5 }, { ma_co: 'indexOf' }] },
    { k: 'lien-ket', t: [
      { ten: 'Node.js: Giới thiệu trình quản lý gói npm', url: 'https://nodejs.org/en/learn/getting-started/an-introduction-to-the-npm-package-manager', loai: 'doc' },
      { ten: 'npm: tài liệu về package.json', url: 'https://docs.npmjs.com/cli/configuring-npm/package-json', loai: 'doc' },
      { ten: 'MDN: Các loại lỗi JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors', loai: 'doc' },
      { ten: 'Tìm video: “npm là gì package.json”', url: 'https://www.youtube.com/results?search_query=npm+l%C3%A0+g%C3%AC+package.json', loai: 'video' }
    ] }
  ]
};
