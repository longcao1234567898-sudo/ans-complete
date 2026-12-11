'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 13,
  muc_tieu: [
    'Hiểu Git giải quyết chuyện gì: lưu lịch sử, quay lại, biết ai sửa gì và vì sao',
    'Nắm ba vùng của Git: thư mục làm việc, khu chuẩn bị, lịch sử',
    'Dùng được `init`, `status`, `add`, `commit`, `log`, `diff`, `restore`',
    'Viết lời nhắn commit đúng quy ước của dự án'
  ],
  hoc: [
    { k: 'p', t: 'Bạn chắc đã từng thấy những tệp tên `bao-cao.docx`, `bao-cao-sua.docx`, `bao-cao-cuoi.docx`, `bao-cao-cuoi-that.docx`. Với mã nguồn còn tệ hơn: hôm qua trang chạy, hôm nay hỏng, và không ai nhớ đã đổi gì. **Git** giải quyết chuyện đó. Nó như một chiếc máy ảnh cho cả dự án: mỗi lần **commit** là một tấm ảnh chụp toàn bộ dự án ở một thời điểm, kèm tên người chụp, giờ chụp, và một lời giải thích.' },
    { k: 'p', t: 'Với dự án của bạn, lịch sử Git còn là **hồ sơ an ninh**: biết lớp bảo vệ nào được thêm lúc nào, ai thêm, vì sao; biết chính xác dòng nào đã đổi khi có sự cố. Ngày mai bạn sẽ thấy một luật của dự án bắt đầu mọi phiên làm việc bằng một lệnh Git.' },
    { k: 'h', t: 'Ba vùng của Git' },
    { k: 'so', t: [
      '**Thư mục làm việc**: các tệp bạn đang mở và sửa, như mọi thư mục bình thường.',
      '**Khu chuẩn bị** (staging area): những thay đổi bạn **chọn** đưa vào tấm ảnh tiếp theo. Lệnh `git add` đưa thay đổi vào đây.',
      '**Lịch sử**: các tấm ảnh đã chụp, nằm trong thư mục ẩn `.git`. Lệnh `git commit` chụp mọi thứ đang ở khu chuẩn bị.'
    ] },
    { k: 'p', t: 'Vì sao cần khu chuẩn bị ở giữa? Vì nó cho bạn **chọn**. Bạn có thể vừa sửa một lỗi vừa thêm một dòng tài liệu, rồi chụp hai tấm ảnh riêng: mỗi tấm một việc. Đó chính là điều kiện để làm theo luật “một bug một commit” ở [[9]].' },
    { k: 'h', t: 'Lần đầu dùng Git trên một máy' },
    { k: 'ma', ngon: 'sh', ten: 'khai tên một lần', t: ma`
      git config --global user.name "Tên Của Bạn"
      git config --global user.email "email-cua-ban@example.com"
    ` },
    { k: 'p', t: 'Tên và email này được ghi vào **mọi** commit, và sẽ hiện công khai nếu dự án lên GitHub. Nếu không muốn lộ email cá nhân, GitHub có địa chỉ email ẩn danh dạng `…@users.noreply.github.com` trong phần cài đặt của tài khoản ([[14]]).' },
    { k: 'h', t: 'Vòng làm việc hằng ngày' },
    { k: 'ma', ngon: 'sh', ten: 'một vòng', t: ma`
      git status                              # đang có gì thay đổi?
      git diff                                # thay đổi cụ thể từng dòng (chưa add)
      git add server/src/lib/helpers.js       # chọn tệp đưa vào khu chuẩn bị
      git diff --staged                       # xem lại ĐÚNG thứ sắp commit
      git commit -m "Sua dem trung khi gui lai"
      git log --oneline                       # xem lịch sử, mỗi commit một dòng
    ` },
    { k: 'p', t: '`git status` là lệnh bạn gõ nhiều nhất. Đọc ba nhóm của nó: **Untracked files** (tệp mới, Git chưa theo dõi), **Changes not staged for commit** (đã sửa nhưng chưa `add`), **Changes to be committed** (đã `add`, chờ chụp). Trong `git diff`, dòng bắt đầu bằng `+` là thêm vào, dòng bắt đầu bằng `-` là bỏ đi.' },
    { k: 'canh', t: '`git add .` đưa **mọi thứ** trong thư mục hiện tại vào khu chuẩn bị, kể cả tệp nháp và tệp bạn không định đưa, như một tệp `.env` nếu `.gitignore` thiếu dòng chặn nó. Hãy `add` từng tệp có tên, và **luôn** chạy `git diff --staged` trước khi commit. Một khoá bí mật đã lọt vào commit thì nằm trong lịch sử mãi mãi, kể cả khi commit sau bạn xoá nó đi ([[14]]).' },
    { k: 'h', t: 'Quay lại' },
    { k: 'bang', dau: ['Muốn', 'Lệnh'],
      dong: [
        ['Bỏ mọi sửa đổi **chưa add** của một tệp, trở về bản đã lưu gần nhất', '`git restore ten-tep`'],
        ['Lấy một tệp ra khỏi khu chuẩn bị, **giữ nguyên** nội dung đang sửa', '`git restore --staged ten-tep`'],
        ['Xem lại một commit cũ (trên máy thật)', '`git show <mã commit>`']
      ] },
    { k: 'canh', t: '`git restore ten-tep` **xoá hẳn** những gì bạn sửa mà chưa `add`, không hỏi lại, không có thùng rác, giống `rm` ở [[10]]. Chạy `git diff` trước để chắc mình đang bỏ đúng thứ cần bỏ.' },
    { k: 'h', t: 'Lời nhắn commit: lá thư gửi tương lai' },
    { k: 'p', t: 'Sáu tháng nữa, người đọc commit (có khi chính là bạn) không còn nhớ bối cảnh. Dòng **tiêu đề** nói đã làm gì; phần **thân** nói **vì sao**, và đã kiểm thế nào. Dự án có quy ước rõ:' },
    { k: 'luat', t: 'Commit: tiếng Việt **không dấu** ở dòng tiêu đề, thân commit ghi rõ vì sao + kết quả kiểm thử.' },
    { k: 'ma', ngon: 'text', ten: 'một lời nhắn commit tốt', t: ma`
      Sua dem trung khi nguoi dan bam Gui hai lan

      Vi sao: mang cham, nguoi dan bam Gui lan hai thi may chu tao hai
      ho so giong nhau, hai ma tra cuu. Nay lan gui lai trong 24 gio
      duoc nhan ra va tra lai ma cu (200) thay vi tao moi (201).

      Kiem: viet test do truoc khi sua; sau khi sua test xanh;
      cd server && npm test xanh toan bo.
    ` },
    { k: 'p', t: 'Tiêu đề không dấu hiện đúng ở mọi công cụ, mọi cửa sổ dòng lệnh. Thân commit thì cứ viết thoải mái. Lời nhắn kiểu `sua loi`, `update`, `abc` thì vô dụng: nó không nói lỗi gì, vì sao, đã kiểm chưa.' },
    { k: 'du-an', t: 'Gõ `git log --oneline` trong dự án thật, bạn sẽ thấy các tiêu đề như `P151: tai lieu - …`: phần đầu là mã phiên làm việc, rồi tới việc đã làm, không dấu. Mỗi commit đúng một việc. Đó là thứ giúp một phiên kiểm độc lập sau này đọc lại được từng bản vá ([[86]]).' }
  ],
  lam: [
    { k: 'thu', id: '13t', loai: 'shell',
      de: 'Tạo kho Git đầu tiên và chụp hai tấm ảnh:\n\n1. Tạo thư mục `hop-thu`, đi vào, `git init`.\n2. Khai tên: `git config --global user.name "…"` (tên tuỳ bạn).\n3. Tạo `README.md` có một dòng tiêu đề, `git add README.md`, commit với lời nhắn có chữ `README`.\n4. Tạo thư mục `src` và tệp `src/chao.js` có một dòng `console.log`, rồi `add` và commit lần hai.\n5. Xem lịch sử bằng `git log --oneline`.\n\nGõ `git status` sau **mỗi** bước để nhìn ba vùng thay đổi thế nào.',
      mau: '',
      giai: ma`
        mkdir hop-thu
        cd hop-thu
        git init
        git config --global user.name "Ban Hoc"
        echo "# Hộp thư An Ninh Số" > README.md
        git status
        git add README.md
        git commit -m "Them README"
        mkdir src
        echo "console.log('chào');" > src/chao.js
        git add src/chao.js
        git commit -m "Them chao.js"
        git log --oneline
      `,
      goi_y: ['`git init` phải chạy **bên trong** thư mục `hop-thu`.', 'Commit: `git commit -m "Them README"` (lời nhắn trong ngoặc kép).', 'Gõ `git status` mà thấy “nothing to commit, working tree clean” là mọi thứ đã vào lịch sử.'],
      kiem: [{ git_commit: 2, kho: '~/hop-thu' }, { git_sach: true }, { commit_co: 'README' }, { lenh_da_go: 'git config' }, { lenh_da_go: 'git log' }] },
    { k: 'thu', id: '13t2', loai: 'shell',
      de: 'Hai việc, **hai commit**. Trong dự án mẫu, bạn cần làm hai việc không liên quan:\n\n- Thêm dòng `sao-luu/` vào cuối `.gitignore`.\n- Thêm một dòng giới thiệu vào cuối `README.md`.\n\nSửa **cả hai** tệp trước, rồi dùng khu chuẩn bị để tách thành hai commit riêng: commit đầu **chỉ** có `.gitignore` (lời nhắn có chữ `sao-luu`), commit sau chỉ có `README.md`. Trước mỗi commit, kiểm bằng `git diff --staged`.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        echo "sao-luu/" >> .gitignore
        echo "Trang tiếp nhận phản ánh của người dân." >> README.md
        git status
        git add .gitignore
        git diff --staged
        git commit -m "Bo qua thu muc sao-luu"
        git add README.md
        git commit -m "Bo sung gioi thieu trong README"
        git log --oneline
      `,
      giai_thich: 'Dự án mẫu có sẵn 3 commit; xong bài là 5. Nếu `git add .` rồi commit một lần, bạn chỉ có 4 và hai việc bị dính vào nhau: muốn bỏ một việc là phải bỏ cả hai.',
      goi_y: ['Nối thêm một dòng vào cuối tệp: `echo "sao-luu/" >> .gitignore` (hai dấu `>`).', 'Chỉ `git add .gitignore` cho commit đầu.', 'Sau commit đầu, `git status` vẫn còn `README.md` chờ: đúng như mong đợi.'],
      kiem: [{ git_commit: 5, kho: '~/hop-thu-mau' }, { commit_co: 'sao-luu' }, { git_sach: true }, { tep: '~/hop-thu-mau/.gitignore', co_chu: 'sao-luu/' }, { lenh_da_go: 'git diff --staged' }] },
    { k: 'may', tieu: 'Git trên máy thật', buoc: [
      'Khai tên và email một lần: `git config --global user.name "…"` và `git config --global user.email "…"`.',
      'Vào thư mục `hoc-web`, gõ `git init`, rồi `git status`: các tệp từ những ngày trước hiện ở nhóm Untracked.',
      'Thêm tệp `chao.js` (`git add chao.js`), commit. Sửa nó, xem `git diff`, rồi commit lần hai với lời nhắn đúng quy ước.',
      'Mở thư mục trong VS Code, bấm Ctrl+Shift+G: bảng Source Control hiện đúng những gì `git status` nói. Bấm vào một tệp đã sửa để xem diff hai cột.',
      'Gõ `git log --oneline` và chép kết quả vào ô ghi chép.'
    ] },
    { k: 'tu-luan', id: '13-tach', de: 'Bạn vừa sửa xong một lỗi đếm sai trong `helpers.js`, và lúc đó cũng đã tiện tay đổi tên vài biến trong `submissions.js` cho dễ đọc. Bạn sẽ đưa những thay đổi này vào lịch sử thế nào? Viết thử tiêu đề và thân commit cho phần sửa lỗi.',
      goi_y: 'Ý đúng: tách riêng, phần sửa lỗi là một commit chỉ chứa helpers.js (add từng tệp, kiểm git diff --staged); phần đổi tên là việc ngoài phạm vi, lẽ ra không nên làm (luật không sửa ngoài phạm vi): bỏ đi bằng git restore, hoặc nếu nhóm đồng ý thì để commit riêng sau, có kiểm riêng. Lời nhắn: tiêu đề không dấu nói đã sửa gì; thân nói vì sao (lỗi gây hậu quả gì) và đã kiểm thế nào (test đỏ trước, xanh sau, npm test toàn bộ). Trừ điểm nếu gộp một commit hoặc lời nhắn kiểu “sua loi”.' }
  ],
  kiem: [
    { id: '13a', hoi: '`git add` làm gì?', chon: ['Đưa thay đổi vào khu chuẩn bị, để commit tiếp theo chụp nó', 'Tải mã lên GitHub', 'Tạo một kho Git mới', 'Lưu tệp đang mở trong VS Code'], dung: 0, giai: '`add` chỉ chọn thay đổi vào khu chuẩn bị. Chụp vào lịch sử là `commit`; đưa lên GitHub là `push` ([[14]]).' },
    { id: '13b', hoi: '`git status` báo `Changes not staged for commit: modified: README.md`. Nghĩa là gì?', chon: ['README.md chưa bao giờ được theo dõi', 'README.md đã vào lịch sử, không còn gì để làm', 'README.md đã sửa nhưng chưa `git add`', 'README.md đã bị xoá'], dung: 2, giai: '“not staged” là chưa vào khu chuẩn bị. Gõ `git add README.md` để đưa vào.' },
    { id: '13c', hoi: 'Lời nhắn commit nào đúng quy ước của dự án?', chon: ['`sua loi`', '`Sửa lỗi đếm trùng khi gửi lại` (có dấu), không có thân', '`update`', '`Sua dem trung khi gui lai`, thân nói vì sao và kết quả chạy test'], dung: 3, giai: 'Quy ước: tiêu đề tiếng Việt không dấu, thân ghi rõ vì sao và kết quả kiểm thử.' },
    { id: '13d', hoi: 'Lệnh nào **xoá hẳn** những sửa đổi chưa `add` của một tệp?', chon: ['`git restore --staged ten-tep`', '`git restore ten-tep`', '`git log ten-tep`', '`git status ten-tep`'], dung: 1, giai: '`git restore ten-tep` đưa tệp về bản đã lưu gần nhất, mất luôn phần chưa add. Có `--staged` thì chỉ lấy tệp ra khỏi khu chuẩn bị, nội dung giữ nguyên.' }
  ],
  them: [
    { k: 'thu', id: '13u', loai: 'shell', cao: true,
      de: 'Thử thách “lỡ tay”. Trong dự án mẫu, hãy cố ý gây hai tai nạn rồi gỡ cả hai **bằng Git**, không gõ lại nội dung tệp:\n\n1. Tai nạn 1: xoá sạch nội dung `server/index.js` bằng `echo "" > server/index.js`.\n2. Tai nạn 2: tạo tệp nháp `nhap.txt`, rồi lỡ tay `git add .` (cả tệp hỏng lẫn tệp nháp vào khu chuẩn bị).\n3. Gỡ: lấy cả hai ra khỏi khu chuẩn bị, đưa `server/index.js` về như cũ, xoá `nhap.txt`.\n\nXong thì `git status` phải báo sạch, và `server/index.js` có lại dòng `app.listen(4000);`.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        echo "" > server/index.js
        touch nhap.txt
        git add .
        git status
        git restore --staged nhap.txt
        git restore --staged server/index.js
        git restore server/index.js
        rm nhap.txt
        git status
      `,
      giai_thich: 'Thứ tự quan trọng: `restore --staged` trước để đưa thay đổi ra khỏi khu chuẩn bị, rồi `restore` để bỏ nó khỏi thư mục làm việc. Tệp nháp chưa từng được commit nên Git không “khôi phục” được nó; chỉ cần xoá.',
      goi_y: ['`git status` cho biết hai tệp đang ở “Changes to be committed”.', 'Lấy ra khỏi khu chuẩn bị: `git restore --staged ten-tep`, từng tệp một.', 'Đưa tệp hỏng về bản cũ: `git restore server/index.js`; tệp nháp thì `rm`.'],
      kiem: [{ tep: '~/hop-thu-mau/server/index.js', co_chu: 'app.listen(4000)' }, { khong_tep: '~/hop-thu-mau/nhap.txt' }, { git_sach: true }, { lenh_da_go: 'git restore --staged' }, { lenh_da_go: 'git add .', ten: 'Đã thực sự gây tai nạn 2 (git add .)' }] },
    { k: 'lien-ket', t: [
      { ten: 'Sách Pro Git, bản tiếng Việt (miễn phí)', url: 'https://git-scm.com/book/vi/v2', loai: 'doc' },
      { ten: 'Learn Git Branching: học Git bằng trò chơi (có tiếng Việt)', url: 'https://learngitbranching.js.org/?locale=vi', loai: 'cong-cu' },
      { ten: 'Tìm video: “học Git cơ bản commit”', url: 'https://www.youtube.com/results?search_query=h%E1%BB%8Dc+Git+c%C6%A1+b%E1%BA%A3n+commit', loai: 'video' }
    ] }
  ]
};
