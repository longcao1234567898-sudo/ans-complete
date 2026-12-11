'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 9,
  muc_tieu: [
    'Biết mỗi công cụ dùng để làm gì: trình duyệt, VS Code, Node.js và npm, Git',
    'Cài đúng bản, từ đúng nguồn, rồi tự kiểm bằng lệnh xem phiên bản',
    'Đọc được số phiên bản và hiểu vì sao máy chủ của dự án đòi Node.js 20 trở lên'
  ],
  hoc: [
    { k: 'p', t: 'Phần 1 giải thích web chạy thế nào. Từ hôm nay bạn bắt đầu **tự làm**, và việc đầu tiên của người thợ là sắp đồ nghề. Cả khoá học chỉ cần bốn công cụ, đều miễn phí. Cài một lần, dùng suốt 80 ngày còn lại và cả sau này.' },
    { k: 'bang', dau: ['Công cụ', 'Dùng để', 'Bắt đầu dùng'],
      dong: [
        ['**Trình duyệt** (Chrome, Edge, Firefox, Cốc Cốc)', 'Chạy trang và soi bên trong bằng DevTools', 'Đã dùng từ [[5]]'],
        ['**VS Code**', 'Viết và đọc mã, tìm kiếm cả dự án, có sẵn cửa sổ dòng lệnh', 'Hôm nay'],
        ['**Node.js** (kèm **npm**)', 'Chạy JavaScript bên ngoài trình duyệt: máy chủ, công cụ build, chạy test', 'Hôm nay'],
        ['**Git**', 'Lưu lịch sử thay đổi, làm việc nhóm, đưa mã lên GitHub', 'Cài hôm nay, học ở [[13]]'],
        ['**MySQL**', 'Cơ sở dữ liệu', 'Phần 9, từ [[67]]']
      ] },
    { k: 'h', t: 'Tải ở đâu: chỉ từ trang chính chủ' },
    { k: 'p', t: 'Bộ cài giả là một trong những cách phát tán mã độc phổ biến nhất. Kẻ gian dựng trang trông giống hệt trang gốc, có khi còn mua quảng cáo để trang giả hiện trên cùng kết quả tìm kiếm. Hãy gõ thẳng địa chỉ, và đọc tên miền gốc như ở [[4]]:' },
    { k: 'ds', t: [
      'Node.js: `nodejs.org`',
      'VS Code: `code.visualstudio.com`',
      'Git: `git-scm.com`'
    ] },
    { k: 'canh', t: 'Máy của lập trình viên là một phần của vòng bảo vệ. Trên máy bạn sẽ có mã nguồn, có khi có tệp `.env` chứa khoá thật, có quyền đẩy mã lên kho chung. Một bộ cài giả chạy trên máy bạn là kẻ gian đứng ngay cạnh khoá két của hệ thống giữ danh tính người tố giác.' },
    { k: 'h', t: 'Node.js: JavaScript ra khỏi trình duyệt' },
    { k: 'p', t: 'Ban đầu JavaScript chỉ chạy được trong trình duyệt. Năm 2009, Node.js lấy bộ máy chạy JavaScript của Chrome (tên là V8) đem ra chạy độc lập, rồi thêm những thứ trình duyệt không cho: đọc ghi tệp, mở cổng mạng, chạy lệnh. Nhờ vậy cùng một ngôn ngữ dùng được cho cả giao diện lẫn máy chủ. Trong dự án của bạn, Node.js chạy hai máy chủ, chạy Vite để build giao diện, và chạy toàn bộ bài kiểm thử.' },
    { k: 'p', t: 'Cài Node.js là có luôn **npm** (Node Package Manager), công cụ tải các **gói** (thư viện) người khác viết sẵn, như Express hay React. [[11]] dành riêng cho npm.' },
    { k: 'h', t: 'Đọc số phiên bản' },
    { k: 'p', t: 'Phần mềm thường đánh số theo kiểu **CHÍNH.PHỤ.VÁ**. Với `v22.11.0`: số **chính** 22 chỉ tăng khi có thay đổi có thể làm hỏng mã cũ; số **phụ** 11 tăng khi thêm tính năng mà vẫn tương thích; số **vá** 0 tăng khi chỉ sửa lỗi. Node.js ra bản chính mới hai lần một năm; các bản **số chẵn** được hỗ trợ lâu dài và gắn nhãn **LTS** (Long Term Support). Người mới nên luôn chọn bản LTS.' },
    { k: 'du-an', t: 'Tệp `server/package.json` của dự án có đoạn `"engines": { "node": ">=20" }`, nghĩa là máy chủ cần Node.js **20 trở lên**. Các bài kiểm thử chạy bằng `node --test`, bộ chạy test có sẵn trong Node và được coi là ổn định từ bản 20, nên không cần cài thêm thư viện test nào. Máy cũ còn Node 16 hay 18 sẽ không chạy được.' },
    { k: 'h', t: 'Cài theo hệ điều hành' },
    { k: 'bang', dau: ['Máy', 'Node.js', 'VS Code', 'Git'],
      dong: [
        ['**Windows**', 'Bộ cài LTS ở nodejs.org; bấm Next, giữ mặc định', 'Bộ cài ở code.visualstudio.com; tích “Add to PATH”', 'Git for Windows ở git-scm.com; có kèm Git Bash'],
        ['**macOS**', 'Bộ cài `.pkg` LTS ở nodejs.org', 'Kéo vào Applications; trong VS Code bấm Cmd+Shift+P, chọn “Shell Command: Install ‘code’ command in PATH”', 'Gõ `git --version` trong Terminal, máy sẽ đề nghị cài công cụ dòng lệnh'],
        ['**Ubuntu**', 'Dùng nvm hoặc theo hướng dẫn ở nodejs.org (bản trong kho apt thường cũ)', 'Gói `.deb` ở code.visualstudio.com', '`sudo apt install git`']
      ] },
    { k: 'p', t: 'Cài xong, mở cửa sổ dòng lệnh (Windows: PowerShell hoặc Git Bash; macOS: Terminal) và kiểm từng công cụ:' },
    { k: 'ma', ngon: 'sh', ten: 'kiểm phiên bản', t: ma`
      node -v          # v22.11.0: số của bạn có thể khác, miễn số chính từ 20 trở lên
      npm -v           # 10.9.0
      git --version    # git version 2.47.0
      code --version   # 1.9x.x
    ` },
    { k: 'meo', t: 'Cài xong mà gõ lệnh vẫn báo `command not found` (Windows: “is not recognized as an internal or external command”)? Dòng lệnh tìm chương trình trong một danh sách thư mục tên là **PATH**, và cửa sổ đang mở vẫn giữ danh sách cũ. **Đóng hẳn cửa sổ dòng lệnh rồi mở lại**; vẫn không được thì khởi động lại máy. Chín phần mười trường hợp là vậy.' },
    { k: 'h', t: 'VS Code: vài thiết lập nên làm ngay' },
    { k: 'ds', t: [
      '**Tự lưu**: menu File → Auto Save. Bớt hẳn lỗi “sửa rồi mà chạy vẫn như cũ” vì quên lưu.',
      '**Giao diện tiếng Việt** (tuỳ chọn): bấm Ctrl+Shift+P, gõ “Configure Display Language”.',
      '**Ít tiện ích thôi.** Mỗi tiện ích (extension) là mã của người khác chạy trên máy bạn với quyền đọc mọi tệp trong dự án. Chỉ cài cái thật cần, của nhà phát triển có nhiều lượt cài.'
    ] },
    { k: 'p', t: 'Nếu bạn cài công cụ tự định dạng mã như Prettier, đừng bật “định dạng khi lưu” cho cả dự án. Một lần lưu có thể đổi hàng trăm dòng không liên quan, và bản sửa thật của bạn bị chìm trong đống thay đổi đó, người kiểm rất khó đọc. Dự án có hẳn một luật cho chuyện này:' },
    { k: 'luat', t: '**Một bug một commit.** Không gộp. Không chạy formatter toàn dự án chung với commit vá lỗi.' }
  ],
  lam: [
    { k: 'may', tieu: 'Cài và kiểm bộ đồ nghề trên máy bạn', buoc: [
      'Cài **Node.js** bản LTS từ `nodejs.org`.',
      'Cài **VS Code** từ `code.visualstudio.com`. Mở lên, bật File → Auto Save.',
      'Cài **Git** từ `git-scm.com` (máy Mac: gõ `git --version` rồi làm theo hướng dẫn hiện ra).',
      'Mở một cửa sổ dòng lệnh **mới**, gõ lần lượt `node -v`, `npm -v`, `git --version`, `code --version`. Chép bốn kết quả vào ô ghi chép của ngày hôm nay.',
      'Kiểm: số chính của Node từ 20 trở lên chưa? Nếu chưa, gỡ bản cũ và cài bản LTS mới.'
    ] },
    { k: 'thu', id: '9t', loai: 'shell',
      de: 'Làm lại các bước kiểm đồ nghề trên **máy tập** ngay trong trang, rồi chạy chương trình Node đầu tiên của bạn:\n\n1. Xem phiên bản: `node -v` và `git --version`.\n2. Tạo thư mục `hoc-web` trong thư mục nhà, rồi đi vào đó bằng `cd`.\n3. Tạo tệp `chao.js` có một dòng `console.log(...)` in lời chào. Cách nhanh: `echo "console.log(\'Xin chào\');" > chao.js`. Hoặc gõ `nano chao.js` để mở trình sửa tệp.\n4. Chạy tệp bằng `node chao.js`.',
      mau: '',
      giai: ma`
        node -v
        git --version
        mkdir hoc-web
        cd hoc-web
        echo "console.log('Xin chào');" > chao.js
        node chao.js
      `,
      goi_y: ['Tạo thư mục: `mkdir hoc-web`; đi vào: `cd hoc-web`.', 'Dấu `>` ghi chữ ra tệp: `echo "console.log(\'Xin chào\');" > chao.js`.', 'Gõ `ls` để chắc tệp đã có, `cat chao.js` để xem nội dung.'],
      kiem: [{ lenh_da_go: 'node -v' }, { lenh_da_go: 'git --version' }, { thu_muc: '~/hoc-web' }, { tep: '~/hoc-web/chao.js', co_chu: 'console.log' }, { lenh_da_go: 'node chao.js' }, { cwd: '~/hoc-web' }] },
    { k: 'thu', id: '9t2', loai: 'js',
      de: 'Một đồng nghiệp gửi bạn kết quả `node -v` trên máy họ: `v22.11.0`. Viết mã đọc chuỗi đó và in ra ba dòng:\n\n1. Số phiên bản **chính**, dạng số (22).\n2. `true` nếu máy này đủ để chạy máy chủ của dự án (số chính **từ 20 trở lên**).\n3. `true` nếu đây là dòng LTS (số chính **chẵn**). Một số là chẵn khi `so % 2 === 0`; dấu `%` cho **số dư** của phép chia.',
      mau: ma`
        const banNode = 'v22.11.0';
        // bỏ chữ v ở đầu: banNode.slice(1) cho '22.11.0'
        // cắt theo dấu chấm, lấy phần đầu, đổi thành số
      `,
      giai: ma`
        const banNode = 'v22.11.0';
        const chinh = Number(banNode.slice(1).split('.')[0]);
        console.log(chinh);
        console.log(chinh >= 20);
        console.log(chinh % 2 === 0);
      `,
      giai_thich: '`slice(1)` bỏ ký tự đầu, `split(\'.\')` cắt thành `[\'22\', \'11\', \'0\']`, `[0]` lấy phần đầu, `Number(...)` đổi chữ thành số để so sánh được. Nếu quên `Number`, phép so sánh vẫn có thể ra đúng một cách tình cờ, nhưng so sánh hai **chuỗi** là so từng ký tự: `\'9\' >= \'20\'` cho `true`.',
      goi_y: ['Ghép nhiều bước trên một dòng: `Number(banNode.slice(1).split(\'.\')[0])`.', 'So sánh “từ 20 trở lên”: `chinh >= 20`.', 'Chẵn: `chinh % 2 === 0`.'],
      kiem: [{ log: '22' }, { log: 'true' }, { log_so: 3 }, { ma_co: 'split' }, { ma_co: '%' }] },
    { k: 'tu-luan', id: '9-nguon', de: 'Bạn tìm “tải Node.js”. Kết quả đầu tiên có nhãn **Quảng cáo**, địa chỉ là `nodejs-download.example.net`. Bạn làm gì, và vì sao? Với một dự án giữ danh tính người tố giác, vì sao máy tính của lập trình viên cũng là thứ cần bảo vệ?',
      goi_y: 'Ý đúng: không bấm; tên miền gốc là example.net, không phải nodejs.org; quảng cáo tìm kiếm có thể bị kẻ gian mua; gõ thẳng nodejs.org. Máy lập trình viên chứa mã nguồn, có thể có tệp .env với khoá thật, có quyền đẩy mã lên kho chung; mã độc trên máy đó có thể lấy khoá giải mã danh tính hoặc chèn mã xấu vào dự án. Thêm điểm nếu nhắc kiểm tiện ích VS Code và chỉ cài thứ cần.' }
  ],
  kiem: [
    { id: '9a', hoi: 'Node.js dùng để làm gì?', chon: ['Chạy JavaScript bên ngoài trình duyệt: máy chủ, công cụ build, chạy test', 'Thay thế trình duyệt để xem trang web', 'Soạn thảo mã có tô màu', 'Lưu lịch sử thay đổi của mã nguồn'], dung: 0, giai: 'Node.js đưa bộ máy JavaScript ra khỏi trình duyệt và thêm khả năng đọc tệp, mở cổng mạng. Soạn mã là việc của VS Code, lưu lịch sử là việc của Git.' },
    { id: '9b', hoi: 'Với phiên bản `v20.18.1`, số nào tăng lên khi có thay đổi có thể làm hỏng mã cũ?', chon: ['1', '18', 'chữ v', '20'], dung: 3, giai: 'Số đầu là số chính. 18 là số phụ (thêm tính năng, vẫn tương thích), 1 là số vá (chỉ sửa lỗi).' },
    { id: '9c', hoi: 'Vừa cài Node.js xong, gõ `node -v` thì báo “command not found”. Nên làm gì trước tiên?', chon: ['Cài lại hệ điều hành', 'Đóng hẳn cửa sổ dòng lệnh rồi mở lại', 'Tải Node.js từ một trang khác', 'Đổi tên tệp thành node.exe'], dung: 1, giai: 'Cửa sổ đang mở vẫn giữ danh sách PATH cũ, chưa biết chỗ Node vừa được cài. Mở cửa sổ mới (hoặc khởi động lại máy) là đủ trong hầu hết trường hợp.' },
    { id: '9d', hoi: 'Vì sao không nên bật “tự định dạng khi lưu” cho cả dự án khi đang sửa một lỗi?', chon: ['Vì định dạng làm mã chạy chậm hơn', 'Vì VS Code sẽ xoá các chú thích', 'Vì một lần lưu có thể đổi hàng trăm dòng không liên quan, lẫn vào bản vá và làm khó người kiểm', 'Vì Git không lưu được tệp đã định dạng'], dung: 2, giai: 'Luật dự án: một bug một commit, không chạy formatter toàn dự án chung với commit vá lỗi. Bản vá phải nhỏ và dễ đọc thì mới kiểm được.' }
  ],
  them: [
    { k: 'thu', id: '9u', loai: 'js', cao: true,
      de: 'Thử thách: nhóm có ba máy, `node -v` cho ra ba kết quả trong mã mẫu. In ra ba dòng `true`/`false`, mỗi dòng cho biết **một** máy có chạy được máy chủ của dự án không (số chính từ 20 trở lên). Phải để mã tự tính, không gõ sẵn `true`/`false`.',
      mau: ma`
        const mayA = 'v18.20.4';
        const mayB = 'v20.18.1';
        const mayC = 'v22.11.0';
        // in ba dòng
      `,
      giai: ma`
        const mayA = 'v18.20.4';
        const mayB = 'v20.18.1';
        const mayC = 'v22.11.0';
        console.log(Number(mayA.slice(1).split('.')[0]) >= 20);
        console.log(Number(mayB.slice(1).split('.')[0]) >= 20);
        console.log(Number(mayC.slice(1).split('.')[0]) >= 20);
      `,
      giai_thich: 'Ba dòng là `false`, `true`, `true`. Bạn vừa viết cùng một đoạn ba lần; ở [[30]] bạn sẽ học cách gói nó vào một **hàm** để viết một lần, dùng nhiều lần.',
      goi_y: ['Dùng lại đúng biểu thức ở bài 9t2, thay tên biến.', 'Viết thẳng phép so sánh vào trong `console.log(...)`.'],
      kiem: [{ log: 'false' }, { log: 'true' }, { log_so: 3 }, { ma_khong: 'console.log(true)', bao: 'Hãy để mã tự so sánh, đừng gõ sẵn true.' }, { ma_khong: 'console.log(false)', bao: 'Hãy để mã tự so sánh, đừng gõ sẵn false.' }] },
    { k: 'lien-ket', t: [
      { ten: 'Node.js: trang tải chính thức', url: 'https://nodejs.org/en/download', loai: 'cong-cu' },
      { ten: 'VS Code: hướng dẫn cài đặt', url: 'https://code.visualstudio.com/docs/setup/setup-overview', loai: 'doc' },
      { ten: 'Git: trang tải chính thức', url: 'https://git-scm.com/downloads', loai: 'cong-cu' },
      { ten: 'Tìm video: “cài đặt Node.js và VS Code”', url: 'https://www.youtube.com/results?search_query=c%C3%A0i+%C4%91%E1%BA%B7t+Node.js+v%C3%A0+VS+Code', loai: 'video' }
    ] }
  ]
};
