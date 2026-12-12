'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 10,
  muc_tieu: [
    'Đọc được dấu nhắc của dòng lệnh và luôn biết mình đang đứng ở thư mục nào',
    'Phân biệt đường dẫn tuyệt đối và tương đối; dùng đúng `~`, `.` và `..`',
    'Dùng thành thạo `pwd`, `ls`, `cd`, `mkdir`, `touch`, `cp`, `mv`, `rm`, và nhớ rằng `rm` không có thùng rác'
  ],
  hoc: [
    { k: 'p', t: 'Gần như mọi công cụ của lập trình viên web đều là **lệnh**: `node`, `npm`, `git`. Máy chủ thật trên mạng thì không có màn hình, không có chuột; bạn điều khiển nó hoàn toàn bằng dòng lệnh. Toàn bộ tài liệu triển khai của dự án cũng viết bằng lệnh. Hai ngày tới giúp bạn hết sợ cái cửa sổ chữ trắng nền đen này.' },
    { k: 'p', t: 'Mở dòng lệnh: trên **macOS** là ứng dụng Terminal; trên **Windows** nên dùng **Git Bash** (cài kèm Git ở [[9]]) vì lệnh của nó giống hệt máy chủ Linux; trong VS Code bấm Ctrl+` để mở dòng lệnh ngay dưới mã ([[12]]).' },
    { k: 'h', t: 'Dấu nhắc và thư mục hiện tại' },
    { k: 'ma', ngon: 'text', ten: 'dấu nhắc', t: ma`
      ban@may-cua-ban:~/hoc-web$ _
    ` },
    { k: 'p', t: 'Đọc từ trái sang: tên người dùng `ban`, tên máy, rồi **thư mục hiện tại** `~/hoc-web`, rồi dấu `$` báo “mời gõ lệnh”. Mọi lệnh bạn gõ đều chạy **tại** thư mục hiện tại: tạo tệp thì tệp nằm ở đó, tìm tệp thì tìm ở đó. Phần lớn lỗi của người mới là đứng nhầm chỗ, nên thói quen số một là gõ `pwd` (print working directory) khi không chắc.' },
    { k: 'h', t: 'Cây thư mục' },
    { k: 'p', t: 'Ổ đĩa được tổ chức như một cái cây lộn ngược: gốc ở trên, các thư mục con toả xuống. Đây là một phần cây của dự án sau khi bạn tải về máy:' },
    { k: 'ma', ngon: 'text', ten: 'tree', t: ma`
      /home/ban
      └── hop-thu
          ├── docs
          │   └── adr
          ├── server
          │   ├── package.json
          │   └── src
          │       ├── index.js
          │       └── lib
          │           └── helpers.js
          └── src
              └── App.tsx
    ` },
    { k: 'bang', dau: ['Ký hiệu', 'Nghĩa', 'Ví dụ'],
      dong: [
        ['`/`', 'Gốc của cả máy (Linux, macOS)', '`/home/ban`'],
        ['`~`', 'Thư mục nhà của bạn', '`~/hop-thu` chính là `/home/ban/hop-thu`'],
        ['`.`', 'Chính thư mục hiện tại', '`./chao.js`'],
        ['`..`', 'Thư mục cha, lùi lên một bậc', '`cd ..`, `cd ../..`']
      ] },
    { k: 'p', t: '**Đường dẫn tuyệt đối** bắt đầu từ gốc (`/` hoặc `~`) nên đúng ở mọi nơi bạn đứng. **Đường dẫn tương đối** tính từ thư mục hiện tại, nên đổi nghĩa khi bạn đổi chỗ đứng. Đứng ở `~/hop-thu/server` thì `src/lib/helpers.js` là `~/hop-thu/server/src/lib/helpers.js`, còn `../docs` là `~/hop-thu/docs`.' },
    { k: 'du-an', t: 'Tài liệu dự án luôn ghi đường dẫn **tương đối tính từ gốc dự án**, như `server/src/lib/helpers.js` hay `docs/adr/`. Lý do: mỗi người để dự án ở một chỗ khác nhau trên máy mình, chỉ phần từ gốc dự án trở xuống là giống nhau. Lệnh `cd server && npm test` trong `CLAUDE.md` nghĩa là: từ gốc dự án, đi vào thư mục `server`, **rồi nếu thành công** thì chạy test. Dấu `&&` nối hai lệnh như vậy.' },
    { k: 'h', t: 'Mười lệnh đầu tiên' },
    { k: 'bang', dau: ['Lệnh', 'Làm gì', 'Ví dụ'],
      dong: [
        ['`pwd`', 'In thư mục hiện tại', '`pwd`'],
        ['`ls`', 'Liệt kê; `-a` hiện cả tệp ẩn (tên bắt đầu bằng dấu chấm), `-l` hiện chi tiết', '`ls -la`'],
        ['`cd`', 'Đi tới thư mục; `cd` không kèm gì thì về nhà', '`cd server/src`, `cd ..`'],
        ['`mkdir`', 'Tạo thư mục; `-p` tạo cả chuỗi thư mục lồng nhau', '`mkdir -p server/src/lib`'],
        ['`touch`', 'Tạo tệp rỗng', '`touch .env.example`'],
        ['`cat`', 'In nội dung tệp', '`cat README.md`'],
        ['`cp`', 'Chép; `-r` để chép cả thư mục', '`cp .env.example .env`'],
        ['`mv`', 'Chuyển chỗ, hoặc đổi tên', '`mv nhap.md docs/`'],
        ['`rm`', 'Xoá; `-r` để xoá cả thư mục', '`rm nhap.md`'],
        ['`tree`', 'Vẽ cây thư mục (máy thật có thể phải cài thêm)', '`tree`']
      ] },
    { k: 'p', t: 'Lệnh `cp .env.example .env` trong bảng không phải ví dụ bịa: đó là bước đầu tiên khi dựng dự án. Tệp `.env.example` liệt kê các biến cấu hình cần có, với giá trị trống; bạn chép nó thành `.env` rồi điền khoá thật vào. `.env` có khoá thật nên **không bao giờ** được đưa lên GitHub ([[14]]).' },
    { k: 'canh', t: '`rm` xoá thẳng, **không qua thùng rác**, không hỏi lại. `rm -r` sai chỗ là mất cả thư mục, không lấy lại được. Trước khi xoá: `pwd` để biết mình đang đứng đâu, `ls` để xem đúng thứ sắp xoá. Cẩn thận với dấu cách: `rm -r ~/hoc-web/nhap` xoá một thư mục, nhưng lỡ gõ `rm -r ~/hoc-web /nhap` (thừa một dấu cách) là lệnh hiểu thành xoá **hai** thứ, trong đó có cả `~/hoc-web`.' },
    { k: 'h', t: 'Ba phím tiết kiệm nửa thời gian gõ' },
    { k: 'ds', t: [
      '**Tab**: gõ vài chữ đầu của tên tệp hoặc thư mục rồi bấm Tab, máy tự điền nốt. Vừa nhanh vừa tránh gõ sai.',
      '**Mũi tên lên ↑**: gọi lại lệnh vừa gõ để sửa hoặc chạy lại.',
      '**Ctrl+C**: dừng lệnh đang chạy, ví dụ một máy chủ đang chờ yêu cầu. (Trong dòng lệnh, Ctrl+C **không** phải sao chép.)'
    ] },
    { k: 'h', t: 'Khác biệt giữa các máy' },
    { k: 'p', t: 'PowerShell trên Windows viết đường dẫn bằng dấu gạch ngược và có ổ đĩa, như `C:\\Users\\ban\\hoc-web`; Git Bash viết cùng chỗ đó là `/c/Users/ban/hoc-web`. Máy chủ triển khai của dự án chạy Linux, nên khoá học dùng cú pháp Linux; quen nó từ đầu là đỡ bỡ ngỡ khi lên máy chủ.' },
    { k: 'meo', t: 'Linux **phân biệt chữ hoa chữ thường** trong tên tệp: `App.tsx` và `app.tsx` là hai tệp khác nhau. Windows và macOS thường thì không. Đây là nguồn của một lỗi kinh điển: mã viết `import App from \'./app\'` chạy ngon trên máy Windows, rồi hỏng khi build trên máy chủ Linux. Đặt tên tệp nhất quán, và gõ đúng từng chữ.' }
  ],
  lam: [
    { k: 'thu', id: '10t', loai: 'shell',
      de: 'Dựng khung thư mục giống dự án thật trên máy tập. Bắt đầu ở thư mục nhà `~`:\n\n1. Tạo `hop-thu/src`, `hop-thu/server/src/lib` và `hop-thu/docs` (dùng `mkdir -p` để tạo cả chuỗi).\n2. Đi vào `hop-thu/server/src/lib`.\n3. Tạo tệp rỗng `helpers.js` ở đó.\n4. Gõ `pwd` để xác nhận chỗ đang đứng.\n\nGõ `tree ~/hop-thu` bất cứ lúc nào để xem cây.',
      mau: '',
      giai: ma`
        mkdir -p hop-thu/src
        mkdir -p hop-thu/server/src/lib
        mkdir hop-thu/docs
        cd hop-thu/server/src/lib
        touch helpers.js
        pwd
      `,
      goi_y: ['`mkdir -p hop-thu/server/src/lib` tạo một lần cả bốn tầng.', 'Đi vào: `cd hop-thu/server/src/lib` (bấm Tab để tự điền).', 'Tạo tệp rỗng: `touch helpers.js`.'],
      kiem: [{ thu_muc: '~/hop-thu/src' }, { thu_muc: '~/hop-thu/server/src/lib' }, { thu_muc: '~/hop-thu/docs' }, { tep: '~/hop-thu/server/src/lib/helpers.js' }, { cwd: '~/hop-thu/server/src/lib' }, { lenh_da_go: 'pwd' }] },
    { k: 'thu', id: '10t2', loai: 'shell',
      de: 'Đi lại bằng đường dẫn **tương đối** và sắp xếp tệp:\n\n1. Tạo `hop-thu/server` và `hop-thu/docs`, rồi đi vào `hop-thu/server`.\n2. Tạo tệp `.env.example`, rồi chép nó thành `.env` bằng `cp`.\n3. **Không** gõ lại từ `~`: dùng `..` để sang thẳng `hop-thu/docs`.\n4. Tạo tệp `ghi-chu.txt`, rồi đổi tên nó thành `tien-do.md` bằng `mv`.\n5. Lùi lên một bậc để đứng ở `~/hop-thu`. Gõ `ls -a server` để thấy cả hai tệp ẩn.',
      mau: '',
      giai: ma`
        mkdir -p hop-thu/server hop-thu/docs
        cd hop-thu/server
        touch .env.example
        cp .env.example .env
        cd ../docs
        touch ghi-chu.txt
        mv ghi-chu.txt tien-do.md
        cd ..
        ls -a server
      `,
      goi_y: ['`mkdir -p` nhận nhiều đường dẫn cùng lúc: `mkdir -p hop-thu/server hop-thu/docs`.', 'Từ `server` sang `docs`: `cd ../docs` (lùi lên `hop-thu` rồi vào `docs`).', 'Đổi tên: `mv ghi-chu.txt tien-do.md`; lùi lên: `cd ..`.'],
      kiem: [{ tep: '~/hop-thu/server/.env.example' }, { tep: '~/hop-thu/server/.env' }, { tep: '~/hop-thu/docs/tien-do.md' }, { khong_tep: '~/hop-thu/docs/ghi-chu.txt', ten: 'Không còn ghi-chu.txt (đã đổi tên)' }, { lenh_da_go: 'cd ..', ten: 'Đã đi bằng đường dẫn có ..' }, { cwd: '~/hop-thu' }] },
    { k: 'may', tieu: 'Đi một vòng trên máy thật', buoc: [
      'Mở dòng lệnh (macOS: Terminal; Windows: Git Bash). Gõ `pwd`, rồi `ls`. Bạn đang ở đâu?',
      'Gõ `ls -a`. Những tên bắt đầu bằng dấu chấm là tệp và thư mục ẩn; đếm xem có bao nhiêu.',
      'Đi vào thư mục `hoc-web` đã tạo hôm qua (gõ `cd ho` rồi bấm **Tab**). Tạo thư mục `ngay-10` bên trong.',
      'Bấm ↑ vài lần để xem lại các lệnh đã gõ. Gõ `cd` không kèm gì rồi `pwd`: bạn đã về nhà.',
      'Mở thư mục `hoc-web` bằng trình quản lý tệp quen thuộc (Finder, File Explorer): thư mục `ngay-10` vừa tạo bằng lệnh hiện ra ở đó. Dòng lệnh và chuột chỉ là hai cách nhìn cùng một ổ đĩa.'
    ] },
    { k: 'tu-luan', id: '10-duong-dan', de: 'Giải thích cho một người mới: đường dẫn tuyệt đối và tương đối khác nhau thế nào? Vì sao tài liệu dự án ghi `server/src/lib/helpers.js` mà không ghi `/home/ten-ban/hop-thu/server/src/lib/helpers.js`?',
      goi_y: 'Ý đúng: tuyệt đối tính từ gốc (/ hoặc ~), đúng mọi nơi; tương đối tính từ thư mục đang đứng, đổi nghĩa khi đổi chỗ. Tài liệu ghi tương đối từ gốc dự án vì mỗi người để dự án ở chỗ khác nhau (tên người dùng, ổ đĩa, hệ điều hành khác), chỉ phần từ gốc dự án trở xuống là chung; đường tuyệt đối còn lộ tên người dùng, cấu trúc máy cá nhân. Thêm điểm nếu cho ví dụ dùng ..' }
  ],
  kiem: [
    { id: '10a', hoi: 'Đang ở `~/hop-thu/server/src`, bạn gõ `cd ../..`. Giờ bạn ở đâu?', chon: ['`~/hop-thu/server`', '`~`', '`~/hop-thu`', '`/`'], dung: 2, giai: 'Mỗi `..` lùi lên một bậc: từ `server/src` lên `server`, rồi lên `hop-thu`.' },
    { id: '10b', hoi: 'Lệnh nào hiện cả những tệp ẩn như `.env` và `.gitignore`?', chon: ['`ls -a`', '`ls`', '`pwd -a`', '`cat .`'], dung: 0, giai: 'Tệp có tên bắt đầu bằng dấu chấm bị `ls` giấu đi; thêm `-a` (all) để hiện hết.' },
    { id: '10c', hoi: 'Vì sao phải rất cẩn thận với `rm -r`?', chon: ['Vì nó làm máy chạy chậm', 'Vì nó chỉ xoá được tệp nhỏ', 'Vì nó cần quyền quản trị', 'Vì nó xoá thẳng, không qua thùng rác; gõ nhầm đường dẫn là mất luôn'], dung: 3, giai: 'Dòng lệnh không có thùng rác. `pwd` và `ls` trước khi xoá là thói quen rẻ mà cứu bạn nhiều lần.' },
    { id: '10d', hoi: 'Tệp tên `App.tsx` nhưng mã ghi `import App from \'./app\'`. Chạy được trên máy Windows của bạn nhưng hỏng khi build trên máy chủ Linux. Vì sao?', chon: ['Vì máy chủ thiếu Node.js', 'Vì Linux phân biệt chữ hoa chữ thường trong tên tệp', 'Vì Windows tự sửa mã khi lưu', 'Vì đuôi .tsx chỉ chạy được trên Windows'], dung: 1, giai: 'Trên Linux, `app` và `App` là hai tên khác nhau, nên không tìm thấy tệp. Đặt tên nhất quán và gõ đúng từng chữ.' }
  ],
  them: [
    { k: 'thu', id: '10u', loai: 'shell', cao: true,
      de: 'Thử thách: làm mọi việc **mà không rời** thư mục `src` của dự án mẫu.\n\n1. Tải dự án mẫu: `git clone https://example.com/hop-thu-mau.git`, rồi đi vào `hop-thu-mau/src`.\n2. Từ đó, tạo `hop-thu-mau/docs/adr` bằng một đường dẫn tương đối.\n3. Chép `hop-thu-mau/README.md` vào thư mục `docs` (vẫn đứng ở `src`).\n4. Đổi tên bản chép trong `docs` thành `gioi-thieu.md`.\n5. Cuối cùng bạn vẫn đứng ở `~/hop-thu-mau/src`, và `README.md` gốc vẫn còn nguyên.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau/src
        mkdir -p ../docs/adr
        cp ../README.md ../docs/
        mv ../docs/README.md ../docs/gioi-thieu.md
        ls ../docs
      `,
      goi_y: ['Từ `src`, thư mục `docs` nằm ở `../docs`.', '`cp ../README.md ../docs/`: đích là một thư mục thì tệp giữ nguyên tên.', 'Đổi tên: `mv ../docs/README.md ../docs/gioi-thieu.md`.'],
      kiem: [{ thu_muc: '~/hop-thu-mau/docs/adr' }, { tep: '~/hop-thu-mau/docs/gioi-thieu.md', co_chu: 'Hộp thư mẫu' }, { khong_tep: '~/hop-thu-mau/docs/README.md', ten: 'Bản chép đã được đổi tên' }, { tep: '~/hop-thu-mau/README.md', ten: 'README.md gốc vẫn còn' }, { cwd: '~/hop-thu-mau/src' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Khoá học cấp tốc về dòng lệnh', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line', loai: 'doc' },
      { ten: 'Ubuntu: Dòng lệnh cho người mới bắt đầu', url: 'https://ubuntu.com/desktop/docs/en/latest/tutorial/the-linux-command-line-for-beginners/', loai: 'bai' },
      { ten: 'Tìm video: “học dòng lệnh Linux cơ bản”', url: 'https://www.youtube.com/results?search_query=h%E1%BB%8Dc+d%C3%B2ng+l%E1%BB%87nh+Linux+c%C6%A1+b%E1%BA%A3n', loai: 'video' }
    ] }
  ]
};
