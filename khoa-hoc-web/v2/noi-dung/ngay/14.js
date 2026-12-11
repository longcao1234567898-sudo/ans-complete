'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 14,
  muc_tieu: [
    'Làm việc trên nhánh riêng, gộp về `main`, gỡ được xung đột khi gộp',
    'Hiểu kho trên GitHub: `clone`, `fetch`, `pull`, `push`, và `origin/main` thật ra là gì',
    'Làm đúng luật 11 của dự án: kiểm lệch nhánh trước khi đọc mã, kiểm `buglogs/` sau mỗi lần gộp',
    'Viết `.gitignore` chặn tệp bí mật, và biết phải làm gì nếu bí mật đã lỡ vào lịch sử'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua mọi commit nằm trên một đường thẳng. Hôm nay ta tách đường: thử một việc mới mà không làm bẩn bản đang chạy tốt, rồi đưa nó lên GitHub, nơi cả nhóm cùng nhìn một lịch sử. Đây cũng là ngày ôn tập phần 2, nên cuối bài có bảng gom lại sáu ngày vừa qua.' },
    { k: 'h', t: 'Nhánh: một đường làm việc riêng' },
    { k: 'p', t: 'Một **nhánh** (branch) chỉ là một cái tên dán lên một commit, và tự dời theo mỗi commit mới bạn tạo trên nó. Kho mẫu có nhánh chính tên `main`, tên mặc định của GitHub; kho cũ hơn, như dự án thật của bạn, gọi nó là `master`. Nghĩa như nhau. Muốn thử thêm số trực ban vào trang mà chưa chắc đúng, bạn mở nhánh riêng:' },
    { k: 'ma', ngon: 'sh', ten: 'một vòng làm việc trên nhánh', t: ma`
      git switch -c them-so-truc-ban      # tạo nhánh mới và chuyển sang (-c = create)
      # ... sửa tệp, git add, git commit như hôm qua ...
      git switch main                     # quay về nhánh chính: tệp trở lại như cũ
      git merge them-so-truc-ban          # gộp việc của nhánh kia vào main
      git branch -d them-so-truc-ban      # xong việc thì xoá tên nhánh (commit vẫn còn)
      git branch                          # xem các nhánh, dấu * là nhánh đang đứng
    ` },
    { k: 'p', t: 'Khi gộp có hai trường hợp. Nếu từ lúc tách nhánh, `main` **không** có commit mới, Git chỉ việc dời tên `main` tới commit mới nhất của nhánh kia: gọi là **tua nhanh** (fast-forward), không sinh commit nào. Nếu cả hai bên đều có commit mới, Git tạo một **commit gộp** (merge commit) có hai cha. Lịch sử dự án thật đầy những commit gộp tên `Hop nhat #7: …`: mỗi cái là một lần cả một nhánh việc được đưa về `master`.' },
    { k: 'h', t: 'Xung đột: khi hai bên sửa cùng một chỗ' },
    { k: 'p', t: 'Hai nhánh sửa hai tệp khác nhau, hay hai đoạn xa nhau của một tệp, thì Git tự gộp. Nhưng nếu cả hai sửa **cùng một dòng**, Git không đoán thay bạn. Nó dừng lại, báo `CONFLICT`, và viết cả hai phiên bản vào tệp, kẹp giữa ba dòng đánh dấu:' },
    { k: 'ma', ngon: 'text', ten: 'README.md lúc xung đột', t: ma`
      <<<<<<< HEAD
      Số trực ban: 0938 271 645
      =======
      Số trực ban: 0938 271 600
      >>>>>>> them-so-truc-ban
    ` },
    { k: 'so', t: [
      'Phần giữa `<<<<<<< HEAD` và `=======` là bản của nhánh bạn đang đứng; phần dưới, tới `>>>>>>>`, là bản của nhánh đang gộp vào.',
      'Mở tệp, **quyết định** bản nào đúng (hoặc viết bản thứ ba), xoá **cả ba** dòng đánh dấu.',
      '`git add README.md` để báo “đã gỡ xong”, rồi `git commit` để hoàn tất commit gộp.'
    ] },
    { k: 'canh', t: 'Xung đột không phải lỗi của Git mà là một **câu hỏi**: hai người muốn hai điều khác nhau ở cùng một chỗ. Gỡ xung đột trên một tệp bảo mật (ví dụ `.gitignore`, hay tệp kiểm quyền) mà không đọc kỹ cả hai bên là cách dễ nhất để âm thầm mất một lớp bảo vệ.' },
    { k: 'h', t: 'GitHub: kho từ xa' },
    { k: 'p', t: 'GitHub là một máy chủ giữ bản sao kho Git để cả nhóm cùng dùng. Trên máy bạn, kho đó có biệt danh `origin`. Điều hay bị hiểu lầm nhất: `origin/main` **không phải** GitHub lúc này, mà là **bản chụp trên máy bạn** của nhánh `main` trên GitHub, tính tới lần cuối bạn hỏi GitHub. Nên `git status` báo “up to date with origin/main” chỉ có nghĩa là khớp với bản chụp cũ đó.' },
    { k: 'bang', dau: ['Lệnh', 'Làm gì'],
      dong: [
        ['`git clone <địa chỉ>`', 'Chép cả kho lẫn toàn bộ lịch sử về máy, đặt sẵn `origin`'],
        ['`git fetch origin`', 'Hỏi GitHub có gì mới, cập nhật `origin/main`. **Không** đụng vào tệp bạn đang sửa'],
        ['`git merge origin/main`', 'Gộp phần mới vừa tải về vào nhánh của bạn'],
        ['`git pull`', '= `fetch` + `merge` trong một lệnh'],
        ['`git push`', 'Đẩy commit của bạn lên GitHub. Lần đầu với một nhánh mới: `git push -u origin ten-nhanh`'],
        ['`git log --oneline HEAD..origin/main`', 'Liệt kê những commit GitHub có mà máy bạn chưa có'],
        ['`git diff main origin/main`', 'Xem cụ thể từng dòng sắp được gộp về']
      ] },
    { k: 'p', t: 'Nếu ai đó đã đẩy commit lên trước, GitHub **từ chối** lần `push` của bạn (`rejected … fetch first`). Không có nút “đè lên cho xong” nào an toàn: bạn kéo về, gộp, kiểm lại, rồi mới đẩy. Còn khi muốn người khác xem việc của mình trước khi vào nhánh chính, bạn đẩy nhánh riêng lên rồi mở một **pull request** (đề nghị gộp) trên GitHub: người khác đọc từng dòng, góp ý, rồi mới bấm gộp.' },
    { k: 'h', t: 'Luật 11: kiểm lệch nhánh trước khi đọc mã' },
    { k: 'luat', t: '**Kiểm lệch nhánh trước khi đọc mã.** `git fetch origin` rồi `git rev-list --left-right --count HEAD...origin/master`. Lệch → hợp nhất trước, rà soát sau. Ba phiên P01–P03 đã rà soát trên một bản mã lỗi thời 19 commit vì thiếu bước này. Sau mỗi merge, chạy `git check-ignore -v buglogs/BUG-LOG.md` — luật giữ `buglogs/` ở máy đã từng bị xoá một lần trong một commit không liên quan.' },
    { k: 'p', t: 'Lệnh `rev-list` in hai con số, cách nhau một khoảng trắng. Số **bên trái**: commit máy bạn có mà GitHub chưa có (chưa đẩy). Số **bên phải**: commit GitHub có mà máy bạn chưa có. Bên phải khác 0 nghĩa là bạn đang đọc mã cũ: mọi kết luận “chỗ này có lỗi” hay “chỗ này an toàn” đều có thể sai, vì người khác có thể đã sửa (hoặc đã làm hỏng) đúng chỗ đó.' },
    { k: 'p', t: 'Nửa sau của luật nhắm vào một chuyện có thật. Một commit thêm **bộ đếm lượt truy cập**, việc chẳng liên quan gì, đã xoá luôn dòng `buglogs/` khỏi `.gitignore`. Không ai để ý, vì người ta chỉ đọc phần “bộ đếm”. Nếu sau đó ai gõ `git add .`, nhật ký lỗ hổng **chưa vá** sẽ lên GitHub: bản đồ tấn công cho người ngoài. `git check-ignore -v` trả lời đúng một câu: “tệp này còn bị chặn không, bởi dòng nào?”. Không in gì nghĩa là **không còn bị chặn**.' },
    { k: 'h', t: '.gitignore: danh sách những thứ không bao giờ đưa vào kho' },
    { k: 'ma', ngon: 'text', ten: 'trích .gitignore của dự án thật', t: ma`
      node_modules
      dist
      .env
      .env.*
      !.env.example
      server/.env
      sao-luu/
      *.sql.bak
      buglogs/
    ` },
    { k: 'bang', dau: ['Mẫu', 'Khớp với'],
      dong: [
        ['`.env`', 'Mọi tệp tên đúng `.env`, ở bất kỳ thư mục nào'],
        ['`.env.*`', '`.env.local`, `.env.production`… (dấu `*` = mọi chữ, trừ dấu `/`)'],
        ['`!.env.example`', 'Dấu `!` cho theo dõi **lại**: tệp mẫu không chứa khoá thật, nên được đưa lên. Dòng khớp **sau cùng** quyết định'],
        ['`sao-luu/`', 'Dấu `/` ở cuối: chỉ khớp **thư mục**, ở mọi độ sâu (bản sao lưu chứa toàn bộ dữ liệu người dân)'],
        ['`server/.env`', 'Có `/` ở giữa: tính từ gốc kho, đúng một đường dẫn']
      ] },
    { k: 'canh', t: '`.gitignore` chỉ ngăn tệp **chưa** được theo dõi. Tệp đã commit rồi thì thêm vào `.gitignore` cũng vô ích: phải `git rm --cached ten-tep` (bỏ theo dõi, giữ tệp trên máy) rồi commit. Và tệp đó **vẫn nằm trong lịch sử**: ai có kho đều lấy lại được. Nên một khoá bí mật đã lỡ commit, nhất là đã `push`, phải coi là **đã lộ**: việc đầu tiên là **đổi khoá**, rồi mới dọn kho.' },
    { k: 'du-an', t: 'Chú thích trong `.gitignore` của dự án dặn: GitHub có cơ chế quét và **chặn** lần đẩy chứa khoá thật. “Nếu bị chặn, ĐỪNG bấm đường link "unblock" trong thông báo — bấm vào là cho phép khoá thật nằm công khai vĩnh viễn. Hãy gỡ tệp ra khỏi commit rồi đẩy lại.” Và ngay trên dòng `buglogs/` là một cảnh báo: luật này đã từng bị xoá một lần; thấy nó biến mất lần nữa thì dừng lại và kiểm, đừng đẩy gì lên.' },
    { k: 'h', t: 'Ôn tập phần 2: sáu ngày trong một bảng' },
    { k: 'bang', dau: ['Ngày', 'Bạn đã có', 'Dùng lại ở'],
      dong: [
        ['[[9]] Công cụ', 'Node.js, npm, VS Code, Git; tải đúng nguồn', 'Mọi ngày'],
        ['[[10]] Dòng lệnh 1', '`pwd`, `ls`, `cd`, `mkdir`, `cat`, `rm` cẩn thận', 'Mọi ngày, nhất là [[88]]'],
        ['[[11]] npm và lỗi', '`package.json`, `npm install`, đọc vết lỗi từ dưới lên', '[[56]] trở đi'],
        ['[[12]] VS Code', 'Tìm khắp dự án, `grep`, đổi tên an toàn', 'Mọi lần đọc mã dự án'],
        ['[[13]] Git 1', 'Ba vùng, `add` từng tệp, `diff --staged`, lời nhắn commit', '[[86]] (FIX và RETEST)'],
        ['[[14]] Git 2', 'Nhánh, gộp, xung đột, GitHub, luật 11, `.gitignore`', 'Mọi lần bắt đầu làm việc']
      ] }
  ],
  lam: [
    { k: 'thu', id: '14t', loai: 'shell',
      de: 'Một vòng làm việc trọn vẹn trên nhánh:\n\n1. Clone dự án mẫu, đi vào thư mục.\n2. Tạo nhánh `them-so-truc-ban` bằng `git switch -c`.\n3. Thêm dòng `Số trực ban: 0938 271 645` vào cuối `README.md`, rồi `add` và commit.\n4. Về `main`, gộp nhánh kia vào, xoá nhánh đã gộp.\n5. Đẩy lên GitHub bằng `git push`.\n\nGõ `git status` và `git log --oneline` sau mỗi bước để nhìn tên nhánh và `origin/main` dời đi thế nào.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        git switch -c them-so-truc-ban
        echo "Số trực ban: 0938 271 645" >> README.md
        git add README.md
        git commit -m "Them so truc ban vao README"
        git switch main
        git merge them-so-truc-ban
        git branch -d them-so-truc-ban
        git status
        git push
        git log --oneline
      `,
      giai_thich: 'Lúc gộp, `main` chưa có commit mới nào kể từ khi tách nhánh, nên Git chỉ “tua nhanh” tên `main` tới commit của bạn. Trước `push`, `git status` báo nhánh đi trước `origin/main` 1 commit; sau `push` thì báo khớp.',
      goi_y: ['Tạo và sang nhánh mới trong một lệnh: `git switch -c them-so-truc-ban`.', 'Nối một dòng vào cuối tệp: `echo "…" >> README.md` (hai dấu `>`).', 'Phải `git switch main` trước khi `git merge them-so-truc-ban`: lệnh merge gộp nhánh kia **vào nhánh đang đứng**.'],
      kiem: [{ lenh_da_go: 'git switch -c', ten: 'Đã làm việc trên một nhánh mới (git switch -c)' }, { tep: '~/hop-thu-mau/README.md', co_chu: '0938 271 645' }, { git_commit: 4, kho: '~/hop-thu-mau' }, { tren_nhanh: 'main' }, { lenh_da_go: 'git merge' }, { xa_khop: 'origin/main' }, { git_sach: true }] },
    { k: 'thu', id: '14t2', loai: 'shell',
      de: 'Làm `.gitignore` chặn khoá bí mật giống dự án thật. Dự án mẫu mới chặn mỗi tệp tên đúng `.env`.\n\n1. Tạo `.env` chứa `JWT_SECRET=chi-de-tap` rồi `git status`: tệp không hiện ra. Hỏi Git vì sao: `git check-ignore -v .env`.\n2. Tạo `.env.local` chứa cùng dòng đó. `git status` lại hiện nó: lỗ hổng! Thêm dòng `.env.*` vào `.gitignore`.\n3. Tạo `.env.example` chứa `JWT_SECRET=` (để trống: tệp mẫu cho người mới biết cần khai biến gì). Tệp này **nên** được đưa vào kho, nhưng `.env.*` đang chặn nó. Thêm dòng `!.env.example`.\n4. Commit cả `.gitignore` lẫn `.env.example`. Xong thì `git status` phải sạch.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        echo "JWT_SECRET=chi-de-tap" > .env
        git status
        git check-ignore -v .env
        echo "JWT_SECRET=chi-de-tap" > .env.local
        git status
        echo ".env.*" >> .gitignore
        echo "JWT_SECRET=" > .env.example
        git check-ignore -v .env.example
        echo '!.env.example' >> .gitignore
        git check-ignore -v .env.example
        git add .gitignore .env.example
        git diff --staged
        git commit -m "Chan moi tep .env, giu lai .env.example"
        git status
      `,
      giai_thich: 'Thứ tự dòng quan trọng: `!.env.example` phải đứng **sau** `.env.*`, vì dòng khớp sau cùng quyết định. `git diff --staged` trước khi commit là để chắc chắn trong khu chuẩn bị không có `.env` hay `.env.local`. Trên máy thật, viết dòng có dấu `!` trong nháy **đơn** như lệnh mẫu: trong nháy kép, bash hiểu `!` là lệnh gọi lại lịch sử và báo lỗi.',
      goi_y: ['`git check-ignore -v ten-tep` in ra dòng nào của `.gitignore` đang chặn tệp; không in gì là tệp không bị chặn.', 'Nối dòng vào `.gitignore`: `echo ".env.*" >> .gitignore`.', 'Dấu `!` ở đầu dòng nghĩa là “trừ tệp này ra”.'],
      kiem: [{ git_bo_qua: '~/hop-thu-mau/.env' }, { git_bo_qua: '~/hop-thu-mau/.env.local', bao: '.env.local vẫn chưa bị chặn: thêm dòng .env.* vào .gitignore.' }, { tep: '~/hop-thu-mau/.env.example' }, { tep: '~/hop-thu-mau/.gitignore', co_chu: '!.env.example' }, { lenh_da_go: 'git check-ignore' }, { git_sach: true }] },
    { k: 'may', tieu: 'GitHub và luật 11 trên máy thật', buoc: [
      'Tạo tài khoản GitHub (nếu chưa có), bật **xác thực hai lớp** (Settings → Password and authentication). Trong Settings → Emails, bật chế độ giữ kín email để commit dùng địa chỉ `…@users.noreply.github.com`.',
      'Tạo một kho **Private** tên `hoc-web` trên GitHub. Trong thư mục `hoc-web` trên máy: `git remote add origin <địa chỉ kho>` rồi `git push -u origin main` (kho của bạn tên nhánh chính là gì thì dùng tên đó: xem bằng `git branch`).',
      'Vào thư mục dự án thật, chạy đúng ba lệnh của luật 11: `git fetch origin`, `git rev-list --left-right --count HEAD...origin/master`, `git check-ignore -v buglogs/BUG-LOG.md`. Chỉ là lệnh **đọc**, không sửa gì.',
      'Ghi vào ô ghi chép: hai con số của `rev-list` và dòng `check-ignore` in ra. Hai số khác 0 thì ghi lại, **chưa** gộp gì: tới [[86]] bạn sẽ học quy trình làm việc đầy đủ.'
    ] },
    { k: 'tu-luan', id: '14-ngoai-pham-vi', de: 'Bạn mở một commit của đồng nghiệp tên “Them bo dem luot truy cap”. Trong diff, ngoài tệp bộ đếm còn có dòng `-buglogs/` trong `.gitignore`. Bạn làm gì, theo thứ tự nào? Vì sao không “tiện tay sửa luôn trong commit đang làm của mình” cho nhanh?',
      goi_y: 'Ý đúng: dừng lại, KHÔNG git add . / không push gì; kiểm ngay bằng git check-ignore -v buglogs/BUG-LOG.md; khôi phục dòng buglogs/ bằng một commit RIÊNG có lời nhắn nói rõ vì sao (luật một việc một commit), báo người viết commit kia và ghi lại sự việc. Không gộp vào commit của mình vì: lịch sử phải cho thấy luật bảo vệ bị mất lúc nào và được trả lại lúc nào; trộn vào việc khác chính là kiểu đã làm mất dòng đó lần đầu (thay đổi ngoài phạm vi lẫn trong một commit không liên quan). Cộng điểm nếu nhắc kiểm xem buglogs/ đã từng bị add hay push chưa.' }
  ],
  kiem: [
    { id: '14a', hoi: '`git switch -c sua-loi` làm gì?', chon: ['Tạo nhánh mới tên `sua-loi` và chuyển sang nó', 'Xoá nhánh `sua-loi`', 'Gộp nhánh `sua-loi` vào nhánh đang đứng', 'Đẩy nhánh `sua-loi` lên GitHub'], dung: 0, giai: '`-c` nghĩa là create: tạo rồi chuyển sang luôn. Không có `-c` thì chỉ chuyển sang một nhánh đã có.' },
    { id: '14b', hoi: 'Sau `git fetch origin`, lệnh `git rev-list --left-right --count HEAD...origin/master` in `0 19`. Nghĩa là gì?', chon: ['Máy bạn có 19 commit chưa đẩy lên GitHub', 'Hai bên giống hệt nhau', 'Máy bạn thiếu 19 commit đã có trên GitHub: phải hợp nhất trước khi đọc mã', 'Có 19 tệp đang xung đột'], dung: 2, giai: 'Số bên phải đếm commit `origin/master` có mà `HEAD` chưa có. Đó đúng là tình huống của ba phiên P01–P03: rà soát trên bản mã cũ 19 commit.' },
    { id: '14c', hoi: 'Khi nào `git merge` tạo ra một **commit gộp** thay vì chỉ tua nhanh?', chon: ['Khi nhánh đang đứng không có commit mới nào kể từ lúc tách', 'Khi cả hai nhánh đều có commit mới kể từ lúc tách', 'Khi gộp một nhánh vào chính nó', 'Khi chưa từng `push`'], dung: 1, giai: 'Một bên đứng yên thì Git chỉ dời tên nhánh tới trước (fast-forward). Hai bên cùng đi tiếp thì cần một commit có hai cha để nối hai đường.' },
    { id: '14d', hoi: 'Một tệp đang có `<<<<<<< HEAD`, `=======`, `>>>>>>> them-so-truc-ban`. Việc đúng là gì?', chon: ['Commit luôn cho xong, để sau tính', 'Xoá cả tệp đi cho sạch', 'Chạy `git merge` thêm lần nữa', 'Sửa tệp giữ nội dung đúng, xoá cả ba dòng đánh dấu, rồi `git add` và `git commit`'], dung: 3, giai: 'Git đã hỏi bạn một câu: bản nào đúng? Trả lời bằng cách sửa tệp; `git add` báo đã gỡ xong; `git commit` hoàn tất. Máy tập còn chặn commit khi tệp vẫn còn dấu `<<<<<<<`.' },
    { id: '14e', hoi: 'Bạn lỡ commit và `push` tệp `.env` có khoá thật lên GitHub. Việc **quan trọng nhất** là gì?', chon: ['Đổi khoá ngay, coi như khoá đã lộ; rồi gỡ tệp khỏi kho và chặn bằng `.gitignore`', 'Xoá tệp ở commit sau là đủ', 'Đổi tên tệp thành `.env.cu`', 'Bấm đường link “unblock” khi GitHub báo chặn'], dung: 0, giai: 'Tệp vẫn nằm trong lịch sử, ai đã kéo kho về đều có. Chỉ đổi khoá mới làm khoá cũ vô dụng. Còn “unblock” là cho phép khoá thật nằm công khai.' },
    { id: '14f', hoi: '`.gitignore` có dòng `.env.*` rồi tới dòng `!.env.example`. Git **vẫn theo dõi** tệp nào?', chon: ['`.env.local`', '`.env.production`', '`.env.example`', 'Cả ba'], dung: 2, giai: 'Hai tệp đầu khớp `.env.*` nên bị chặn. `.env.example` cũng khớp, nhưng dòng `!.env.example` đứng sau, và dòng khớp sau cùng quyết định.' },
    { id: '14g', hoi: '`git status` báo “Your branch is up to date with \'origin/main\'”. Điều đó có chắc là GitHub không có gì mới?', chon: ['Chắc chắn: Git vừa hỏi GitHub', 'Không chắc: nó chỉ so với lần `git fetch` gần nhất, muốn biết thật phải `git fetch` trước', 'Chắc chắn, nếu máy đang có mạng', 'Không chắc, vì `status` chỉ xem tệp chưa add'], dung: 1, giai: '`origin/main` là bản chụp trên máy bạn. `status` không hỏi GitHub; `fetch` mới hỏi.' },
    { id: '14h', hoi: 'Vì sao luật 11 bắt chạy `git check-ignore -v buglogs/BUG-LOG.md` sau **mỗi** lần gộp?', chon: ['Để đếm xem nhật ký có bao nhiêu lỗi', 'Để đưa nhật ký lỗ hổng lên GitHub cho cả nhóm cùng đọc', 'Vì Git không cho gộp nếu thiếu tệp đó', 'Vì phần vừa gộp về có thể đã xoá dòng chặn `buglogs/`: chuyện đã xảy ra một lần, trong một commit không liên quan'], dung: 3, giai: 'Lần gộp mang về thay đổi của người khác, kể cả thay đổi `.gitignore` mà không ai để ý. Lệnh này trả lời ngay: nhật ký lỗ hổng còn bị chặn không.' }
  ],
  them: [
    { k: 'thu', id: '14u', loai: 'shell', cao: true, dong_nghiep: true,
      de: 'Thử thách “đồng nghiệp đã đẩy trước”. Bạn clone dự án mẫu từ sáng; trong lúc đó một đồng nghiệp đã đẩy lên một commit. Làm đúng luật 11:\n\n1. Clone, đi vào thư mục. `git fetch origin`, rồi `git rev-list --left-right --count HEAD...origin/main` (kho mẫu dùng `main` thay cho `master`).\n2. Trước khi gộp, **đọc** thứ sắp vào: `git log --oneline HEAD..origin/main` và `git diff main origin/main`.\n3. Gộp về (`git merge origin/main` hoặc `git pull`), rồi `git check-ignore -v buglogs/BUG-LOG.md`.\n4. Nếu nhật ký lỗ hổng không còn bị chặn: trả lại dòng chặn bằng **một commit riêng**, đẩy lên, rồi đếm lệch lần nữa cho tới khi ra `0 0`.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        git fetch origin
        git rev-list --left-right --count HEAD...origin/main
        git log --oneline HEAD..origin/main
        git diff main origin/main
        git merge origin/main
        git check-ignore -v buglogs/BUG-LOG.md
        echo "buglogs/" >> .gitignore
        git check-ignore -v buglogs/BUG-LOG.md
        git add .gitignore
        git commit -m "Tra lai luat bo qua buglogs/ bi xoa o commit bo dem"
        git push
        git rev-list --left-right --count HEAD...origin/main
      `,
      giai_thich: 'Trước `fetch`, máy bạn tưởng mình đang mới nhất (`0 0`). Sau `fetch` mới thấy `0 1`. `git diff` cho thấy commit “bộ đếm” còn xoá dòng `buglogs/`: đúng chuyện từng xảy ra với dự án thật. Thử `git push` trước khi gộp, bạn sẽ thấy GitHub từ chối.',
      goi_y: ['Chưa `git fetch` thì máy không biết GitHub có gì mới: cứ chạy nó trước.', 'Trong `git diff main origin/main`, để ý tệp `.gitignore`: dòng bắt đầu bằng `-` là bị xoá.', '`git check-ignore -v` không in gì nghĩa là tệp **không** còn bị chặn.'],
      kiem: [{ lenh_da_go: 'git fetch', ten: 'Đã hỏi GitHub có gì mới (git fetch)' }, { lenh_da_go: 'git rev-list --left-right --count', ten: 'Đã đếm lệch nhánh (git rev-list --left-right --count)' }, { git_commit: 5, kho: '~/hop-thu-mau' }, { git_bo_qua: '~/hop-thu-mau/buglogs/BUG-LOG.md', bao: 'buglogs/ chưa bị chặn trở lại.' }, { lenh_da_go: 'git check-ignore', ten: 'Đã kiểm buglogs/ bằng git check-ignore' }, { xa_khop: 'origin/main' }, { git_sach: true }] },
    { k: 'lien-ket', t: [
      { ten: 'Sách Pro Git tiếng Việt: chương nhánh và kho từ xa', url: 'https://git-scm.com/book/vi/v2', loai: 'doc' },
      { ten: 'Tài liệu gốc về .gitignore (mẫu, dấu !, thứ tự dòng)', url: 'https://git-scm.com/docs/gitignore', loai: 'doc' },
      { ten: 'Learn Git Branching: tập nhánh và gộp bằng hình (có tiếng Việt)', url: 'https://learngitbranching.js.org/?locale=vi', loai: 'cong-cu' },
      { ten: 'Tìm video: “git branch merge cho người mới”', url: 'https://www.youtube.com/results?search_query=git+branch+merge+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi', loai: 'video' }
    ] }
  ]
};
