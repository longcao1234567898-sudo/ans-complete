'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 12,
  muc_tieu: [
    'Mở cả một dự án trong VS Code đúng cách, và biết khi nào không nên “tin” một thư mục lạ',
    'Đi tới đúng chỗ trong vài giây: mở nhanh tệp, tìm trong cả dự án, nhảy tới chỗ định nghĩa',
    'Dùng được một nhóm phím tắt sửa mã, và hiểu luật “không sửa ngoài phạm vi”'
  ],
  hoc: [
    { k: 'p', t: 'Dự án của bạn có hàng trăm tệp: giao diện trong `src/`, máy chủ trong `server/src/`, cơ sở dữ liệu trong `database/`, tài liệu trong `docs/`. Không ai đọc từ đầu đến cuối. Lập trình viên **đi tìm**: mở đúng tệp, nhảy tới đúng dòng, lần theo một cái tên. Hôm nay bạn học cách làm việc đó bằng VS Code, nhanh như lật mục lục.' },
    { k: 'h', t: 'Mở một dự án đúng cách' },
    { k: 'p', t: 'Hãy mở **cả thư mục dự án**, không mở lẻ từng tệp: menu File → Open Folder, hoặc đứng ở gốc dự án trong dòng lệnh và gõ `code .` (dấu chấm là “thư mục hiện tại”, [[10]]). Khi biết cả dự án, VS Code mới tìm được trong mọi tệp, nhảy được tới chỗ hàm được viết, và mở dòng lệnh ngay ở gốc dự án.' },
    { k: 'canh', t: 'Lần đầu mở một thư mục, VS Code hỏi: “Do you trust the authors of the files in this folder?” (bạn có tin tác giả của các tệp này không). Một thư mục có thể chứa thiết lập và tác vụ **tự chạy lệnh** trên máy bạn. Với mã tải từ nguồn bạn không biết rõ, chọn **No**: VS Code mở ở chế độ hạn chế, vẫn đọc được mã nhưng không chạy gì tự động. Chỉ tin dự án của chính mình hoặc của người bạn biết.' },
    { k: 'h', t: 'Bản đồ màn hình' },
    { k: 'bang', dau: ['Vùng', 'Phím', 'Dùng để'],
      dong: [
        ['**Explorer**', 'Ctrl+Shift+E', 'Cây thư mục của dự án'],
        ['**Search**', 'Ctrl+Shift+F', 'Tìm (và thay) trong mọi tệp'],
        ['**Source Control**', 'Ctrl+Shift+G', 'Các thay đổi Git ([[13]])'],
        ['**Extensions**', 'Ctrl+Shift+X', 'Tiện ích cài thêm'],
        ['**Terminal**', 'Ctrl+`', 'Dòng lệnh ngay dưới mã, mở sẵn ở gốc dự án'],
        ['**Command Palette**', 'Ctrl+Shift+P hoặc F1', 'Gọi bất kỳ lệnh nào của VS Code bằng cách gõ tên']
      ] },
    { k: 'p', t: 'Trên máy Mac, thay Ctrl bằng Cmd (riêng Ctrl+` để mở dòng lệnh thì vẫn là Ctrl). Nếu chỉ nhớ được một phím, hãy nhớ **Ctrl+Shift+P**: quên phím gì thì gõ tên việc muốn làm vào đó.' },
    { k: 'h', t: 'Ba cách tới đúng chỗ' },
    { k: 'so', t: [
      '**Ctrl+P: mở nhanh tệp.** Gõ vài chữ của tên tệp, như `helpers`, VS Code gợi ý `server/src/lib/helpers.js`. Gõ thêm `:30` để mở thẳng ở dòng 30.',
      '**Ctrl+Shift+F: tìm trong cả dự án.** Gõ `trust proxy` và bạn thấy ngay mọi tệp nhắc tới thiết lập đó ở [[3]]. Bấm một kết quả là mở đúng dòng.',
      '**F12: tới chỗ định nghĩa.** Đặt con trỏ lên tên một hàm, như `layIpThat`, bấm F12 để nhảy tới nơi hàm đó được viết. **Shift+F12** liệt kê mọi chỗ gọi nó. **Alt+←** để quay lại chỗ cũ.'
    ] },
    { k: 'du-an', t: 'Tìm `trust proxy` trong dự án, kết quả nằm ở cả `server/src/index.js` lẫn `server/src/nen-tang.js`. Đó không phải trùng lặp vô tình. `CLAUDE.md` cảnh báo: dự án có **ba cách khởi động máy chủ** (`index.js`, `may-chu-cong-khai.js`, `may-chu-can-bo.js`, hai cách sau dùng chung `nen-tang.js`). Sửa một lớp bảo vệ ở một tệp thì **phải kiểm cả ba**. Tìm kiếm toàn dự án là cách kiểm nhanh nhất.' },
    { k: 'h', t: 'Tìm kiếm cho giỏi' },
    { k: 'ds', t: [
      'Ba nút cạnh ô tìm: `Aa` phân biệt chữ hoa thường, `ab` chỉ khớp nguyên từ, `.*` dùng biểu thức chính quy ([[35]]).',
      'Bấm dấu ba chấm dưới ô tìm để hiện “files to include”: gõ `server/src` để chỉ tìm trong máy chủ, bớt hẳn kết quả nhiễu.',
      'VS Code **mặc định bỏ qua** `node_modules` và mọi thứ ghi trong `.gitignore`. Vì vậy tìm sẽ không thấy chữ nằm trong `.env` hay `buglogs/`. Tiện, nhưng hãy nhớ chúng vẫn ở đó.'
    ] },
    { k: 'p', t: 'Dòng lệnh có cách tìm tương đương: `grep -rn "chữ cần tìm" thư-mục`, với `-r` là tìm sâu vào mọi thư mục con, `-n` là in số dòng, thêm `-i` để không phân biệt hoa thường. Trên máy chủ thật không có VS Code, `grep` là bạn thân ([[88]]).' },
    { k: 'h', t: 'Sửa nhanh' },
    { k: 'bang', dau: ['Phím', 'Làm gì'],
      dong: [
        ['Ctrl+/', 'Bật tắt chú thích cho dòng đang đứng hoặc các dòng đang chọn'],
        ['Alt+↑, Alt+↓', 'Dời dòng lên, xuống'],
        ['Shift+Alt+↓', 'Nhân đôi dòng'],
        ['Ctrl+D', 'Chọn thêm chỗ tiếp theo giống chữ đang chọn, để sửa nhiều chỗ một lúc'],
        ['Alt+bấm chuột', 'Thêm một con trỏ ở chỗ bấm'],
        ['F2', 'Đổi tên một biến hay hàm **ở mọi chỗ dùng nó**'],
        ['Ctrl+Z, Ctrl+Shift+Z', 'Hoàn tác, làm lại']
      ] },
    { k: 'meo', t: 'Đừng cố thuộc hết. Mỗi tuần tập ba phím, dùng đến khi tay tự bấm, rồi thêm ba phím khác. Bảng phím tắt đầy đủ: Ctrl+Shift+P rồi gõ “Keyboard Shortcuts Reference”.' },
    { k: 'h', t: 'Công cụ mạnh, phạm vi hẹp' },
    { k: 'p', t: 'F2, Ctrl+D và “thay trong mọi tệp” có thể đổi hàng chục tệp chỉ bằng một phím. Khi đang tìm một lỗi, bạn cũng sẽ thường xuyên thấy những thứ khác “trông không ổn”. Cám dỗ lớn nhất là sửa luôn cho tiện. Dự án cấm điều đó:' },
    { k: 'luat', t: '**Không sửa ngoài phạm vi.** Thấy vấn đề khác → ghi vào `docs/NO-KY-THUAT.md` hoặc mở BUG mới. Không tiện tay sửa.' },
    { k: 'p', t: 'Lý do: mỗi thay đổi cần được kiểm. Một bản vá năm dòng thì người kiểm đọc kỹ được; một bản vá năm dòng **lẫn** trong ba trăm dòng “tiện tay” thì không ai đọc kỹ nổi, và lỗi mới chui vào đúng chỗ đó. Ghi lại vấn đề để sửa riêng, có kiểm riêng.' }
  ],
  lam: [
    { k: 'thu', id: '12t', loai: 'shell',
      de: 'Tìm rồi sửa đúng một chỗ, như bạn sẽ làm trong VS Code:\n\n1. Tải dự án mẫu (`git clone https://example.com/hop-thu-mau.git`) và đi vào đó.\n2. Dùng `grep -rn` tìm xem tệp nào nhắc tới `.env`.\n3. Mở đúng tệp đó bằng `nano <tên-tệp>` và **thêm** một dòng `sao-luu/` vào cuối, để Git bỏ qua thư mục chứa bản sao lưu cơ sở dữ liệu. Giữ nguyên mọi dòng cũ.\n4. `cat` tệp đó để kiểm lại.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        grep -rn "env" .
        #ghi [".gitignore","node_modules/\n.env\ndist/\nbuglogs/\nsao-luu/\n"]
        cat .gitignore
      `,
      giai_thich: 'Kết quả `./.gitignore:2:.env` chỉ thẳng tệp và dòng. Dự án thật cũng có dòng `sao-luu/` trong `.gitignore`, vì bản sao lưu cơ sở dữ liệu chứa toàn bộ dữ liệu người dân và không bao giờ được lên GitHub.',
      goi_y: ['`grep -rn "env" .`: dấu chấm cuối là “tìm trong thư mục hiện tại”.', 'Tệp tìm được bắt đầu bằng dấu chấm: `nano .gitignore`.', 'Viết thêm ở dòng cuối, đừng xoá dòng nào; xong bấm Lưu trong trình sửa.'],
      kiem: [{ lenh_da_go: 'grep' }, { tep: '~/hop-thu-mau/.gitignore', co_chu: 'sao-luu/' }, { tep: '~/hop-thu-mau/.gitignore', co_chu: '.env', ten: 'Dòng .env cũ vẫn còn' }, { tep: '~/hop-thu-mau/.gitignore', co_chu: 'buglogs/', ten: 'Dòng buglogs/ cũ vẫn còn' }] },
    { k: 'thu', id: '12t2', loai: 'shell',
      de: 'Điều tra một dự án lạ trong ba phút. Tải dự án mẫu rồi trả lời ba câu, **mỗi câu một dòng**, vào tệp `~/tra-loi.txt`:\n\n1. Tệp nào gọi `listen` (máy chủ mở cổng)? Ghi đường dẫn tương đối, như `thu-muc/ten-tep.js`.\n2. Máy chủ nghe ở cổng nào?\n3. Tệp đó dùng (`require`) gói nào?\n\nGhi dòng đầu bằng `echo "…" > ~/tra-loi.txt`, các dòng sau bằng `>>` để **nối thêm** (một dấu `>` sẽ ghi đè mất dòng trước).',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        grep -rn "listen" .
        cat server/index.js
        echo "server/index.js" > ~/tra-loi.txt
        echo "4000" >> ~/tra-loi.txt
        echo "express" >> ~/tra-loi.txt
        cat ~/tra-loi.txt
      `,
      giai_thich: '`grep -rn "listen" .` cho `./server/index.js:3:app.listen(4000);`: một dòng trả lời cả câu 1 lẫn câu 2. `cat` tệp đó cho câu 3. Lần sau gặp dự án lạ, hãy bắt đầu đúng như vậy: tìm chỗ mở cổng, tìm chỗ đọc cấu hình.',
      goi_y: ['`grep -rn "listen" .` cho biết tên tệp, số dòng và cả dòng mã.', '`cat server/index.js` để đọc trọn tệp.', 'Dòng đầu dùng `>`, hai dòng sau dùng `>>`.'],
      kiem: [{ lenh_da_go: 'grep' }, { tep: '~/tra-loi.txt', co_chu: 'server/index.js' }, { tep: '~/tra-loi.txt', co_chu: '4000' }, { tep: '~/tra-loi.txt', co_chu: 'express' }] },
    { k: 'may', tieu: 'Tập phím trên VS Code thật', buoc: [
      'Trong dòng lệnh, vào thư mục `hoc-web` rồi gõ `code .`. Nếu VS Code hỏi có tin thư mục không: đây là thư mục của chính bạn, chọn Yes.',
      'Bấm **Ctrl+P**, gõ `chao`, Enter: tệp `chao.js` từ [[9]] mở ra.',
      'Bấm **Ctrl+`** để mở dòng lệnh bên dưới; gõ `pwd`: nó đứng sẵn ở `hoc-web`. Gõ `node chao.js`.',
      'Trong `chao.js`, thêm vài dòng `console.log` có cùng một chữ, rồi đặt con trỏ lên chữ đó và bấm **Ctrl+D** vài lần: sửa tất cả một lúc. Thử **Ctrl+/** và **Alt+↑**.',
      'Bấm **Ctrl+Shift+F**, tìm `console`. Ghi vào ô ghi chép ba phím bạn sẽ tập trong tuần này.'
    ] },
    { k: 'tu-luan', id: '12-pham-vi', de: 'Bạn đang sửa một lỗi nhỏ trong `helpers.js`. Trong lúc tìm kiếm, bạn thấy (1) một hàm ở tệp khác viết rất rối, và (2) một chỗ ở tệp thứ ba trông như cũng có lỗi bảo mật. Bạn làm gì với từng thứ? Vì sao dự án cấm “tiện tay sửa”?',
      goi_y: 'Ý đúng: không sửa cả hai trong bản vá hiện tại. (1) hàm rối: ghi vào docs/NO-KY-THUAT.md (nợ kỹ thuật). (2) nghi lỗi bảo mật: mở một BUG mới trong sổ nội bộ buglogs/ (không ghi chi tiết lên GitHub), để sửa riêng ở phiên khác có test và kiểm riêng. Lý do: bản vá nhỏ mới kiểm kỹ được; thay đổi lẫn lộn che mất lỗi mới; mỗi lỗi cần test đỏ trước và kiểm độc lập. Thêm điểm nếu nhắc luật “một bug một commit”.' }
  ],
  kiem: [
    { id: '12a', hoi: 'Bạn chỉ nhớ tên tệp có chữ “helpers”. Cách nhanh nhất để mở nó?', chon: ['Ctrl+Shift+F rồi gõ helpers', 'Ctrl+/', 'F2', 'Ctrl+P rồi gõ helpers'], dung: 3, giai: 'Ctrl+P (Quick Open) tìm theo **tên tệp**. Ctrl+Shift+F tìm theo **nội dung** bên trong tệp.' },
    { id: '12b', hoi: 'Bạn muốn xem mọi chỗ trong dự án có đọc `req.ip`. Dùng gì?', chon: ['Ctrl+P', 'Ctrl+Shift+F', 'Ctrl+`', 'Alt+↑'], dung: 1, giai: 'Ctrl+Shift+F tìm một đoạn chữ trong mọi tệp và liệt kê từng dòng khớp.' },
    { id: '12c', hoi: 'Vì sao ô Search của VS Code không thấy chữ nằm trong `.env` hay trong `buglogs/`?', chon: ['Vì hai chỗ đó đã bị mã hoá', 'Vì VS Code không đọc được tệp có dấu chấm ở đầu', 'Vì mặc định VS Code bỏ qua `node_modules` và mọi thứ ghi trong `.gitignore`', 'Vì hai chỗ đó chỉ có trên GitHub'], dung: 2, giai: 'Thiết lập mặc định dùng `.gitignore` làm danh sách bỏ qua khi tìm. Muốn tìm cả ở đó, bật lại trong phần “files to exclude”.' },
    { id: '12d', hoi: 'Bạn mở một thư mục mã tải từ một nguồn lạ. VS Code hỏi có tin tác giả không. Nên chọn gì?', chon: ['Không tin (chế độ hạn chế) cho tới khi đọc xem nó là gì', 'Tin, vì VS Code đã quét virus', 'Tin, vì chỉ là tệp chữ', 'Tắt luôn câu hỏi này cho mọi thư mục'], dung: 0, giai: 'Thư mục có thể chứa thiết lập và tác vụ tự chạy lệnh. Chế độ hạn chế vẫn cho đọc mã nhưng không chạy gì tự động.' }
  ],
  them: [
    { k: 'thu', id: '12u', loai: 'shell', cao: true,
      de: 'Thử thách: đổi tên một thành phần **ở mọi chỗ**, rồi dùng `grep` chứng minh không sót. Trong dự án mẫu, thành phần `App` nằm ở `src/App.tsx` và được nhập ở `src/main.tsx`. Hãy:\n\n1. Đổi tên tệp `src/App.tsx` thành `src/TrangChu.tsx`.\n2. Sửa tệp mới để hàm tên là `TrangChu` thay vì `App`.\n3. Sửa `src/main.tsx` để nhập từ `./TrangChu`.\n4. Chạy `grep -rn "App" src`: không còn kết quả nào là xong.\n\nTrong VS Code, F2 và đổi tên tệp trong Explorer làm việc này cho bạn; làm tay một lần để hiểu nó làm gì.',
      mau: '',
      giai: ma`
        git clone https://example.com/hop-thu-mau.git
        cd hop-thu-mau
        grep -rn "App" src
        mv src/App.tsx src/TrangChu.tsx
        #ghi ["src/TrangChu.tsx","export default function TrangChu() {\n  return <h1>Hộp thư mẫu</h1>;\n}\n"]
        #ghi ["src/main.tsx","import TrangChu from './TrangChu';\n"]
        grep -rn "App" src
      `,
      giai_thich: 'Lần `grep` đầu cho hai chỗ; lần cuối không còn gì. Đó là cách kiểm “đổi tên có sót không” rẻ nhất. Nhớ là trên Linux `app` và `App` khác nhau ([[10]]), nên thêm `-i` nếu muốn bắt cả chữ thường.',
      goi_y: ['Đổi tên tệp: `mv src/App.tsx src/TrangChu.tsx`.', 'Sửa nội dung: `nano src/TrangChu.tsx` và `nano src/main.tsx`.', 'Hai chỗ cần sửa đúng bằng số kết quả của lần `grep` đầu tiên.'],
      kiem: [{ khong_tep: '~/hop-thu-mau/src/App.tsx', ten: 'Không còn src/App.tsx' }, { tep: '~/hop-thu-mau/src/TrangChu.tsx', co_chu: 'function TrangChu' }, { tep: '~/hop-thu-mau/src/main.tsx', co_chu: './TrangChu' }, { lenh_da_go: 'grep' }] },
    { k: 'lien-ket', t: [
      { ten: 'VS Code: mẹo và thủ thuật (có ảnh động minh hoạ)', url: 'https://code.visualstudio.com/docs/getstarted/tips-and-tricks', loai: 'doc' },
      { ten: 'VS Code: bảng phím tắt cho Windows (PDF)', url: 'https://code.visualstudio.com/shortcuts/keyboard-shortcuts-windows.pdf', loai: 'cong-cu' },
      { ten: 'VS Code: bảng phím tắt cho macOS (PDF)', url: 'https://code.visualstudio.com/shortcuts/keyboard-shortcuts-macos.pdf', loai: 'cong-cu' },
      { ten: 'Tìm video: “học VS Code cho người mới”', url: 'https://www.youtube.com/results?search_query=h%E1%BB%8Dc+VS+Code+cho+ng%C6%B0%E1%BB%9Di+m%E1%BB%9Bi', loai: 'video' }
    ] }
  ]
};
