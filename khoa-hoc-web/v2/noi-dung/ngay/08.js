'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 8,
  muc_tieu: [
    'Kể lại liền mạch hành trình một lá thư tố giác, từ lúc người dân gõ địa chỉ tới lúc cán bộ đọc',
    'Chỉ ra ba mối đe doạ của dự án và trạm nào chặn từng mối',
    'Tự kiểm lại kiến thức phần 1 bằng hai bài thực hành tổng hợp và tám câu hỏi'
  ],
  hoc: [
    { k: 'p', t: 'Bảy ngày qua bạn đã đi qua từng mảnh: byte và chữ, địa chỉ IP, tên miền, HTTP, HTTPS, và cách trình duyệt dựng trang. Hôm nay là ngày **ghép lại**. Không có kiến thức mới nhiều; thay vào đó bạn sẽ theo một lá thư tố giác đi trọn đường, gọi đúng tên từng trạm, và thấy rõ trạm nào bảo vệ người gửi.' },
    { k: 'widget', ten: 'hanh-trinh', loi: 'Bấm “Gửi thử cả hành trình” để lá thư tự đi, hoặc bấm từng trạm để đọc chậm. Mỗi trạm ghi những ngày sẽ học kỹ về nó.' },
    { k: 'h', t: 'Kể lại bằng những gì bạn đã học' },
    { k: 'so', t: [
      '**Gõ địa chỉ.** Người dân gõ hoặc quét mã QR ra `https://example.com`. Trình duyệt hỏi **DNS** để đổi tên miền thành địa chỉ IP ([[4]]).',
      '**Bắt tay HTTPS.** Trình duyệt kết nối tới IP đó ở **cổng 443** ([[3]]). Máy chủ trình **chứng chỉ**; trình duyệt kiểm đúng tên miền, còn hạn, có chữ ký CA đáng tin; hai bên thống nhất khoá mã hoá ([[6]]).',
      '**Tải trang.** Trình duyệt gửi `GET /`, nhận HTML, tải thêm CSS và JavaScript, dựng **cây DOM** rồi vẽ ra màn hình ([[7]]).',
      '**Soạn thư.** Người dân gõ nội dung; mỗi chữ có dấu tốn 2–3 byte **UTF-8** ([[2]]). JavaScript kiểm sơ bộ để người dân sửa ngay, nhưng đó chỉ là tiện ích.',
      '**Gửi.** Trình duyệt gói nội dung thành **JSON**, gửi `POST /api/submissions` tới `api.example.com`, toàn bộ nằm trong đường hầm HTTPS ([[5]]).',
      '**Máy chủ kiểm lại từ đầu.** Nó không tin trình duyệt: lấy IP thật từ `req.ip` để đếm số lần gửi (quá nhiều thì **429**), kiểm độ dài và loại tin (sai thì **400**).',
      '**Cất và trả lời.** Danh tính người gửi (nếu có) được **mã hoá** trước khi lưu vào cơ sở dữ liệu. Máy chủ trả **201 Created** kèm mã tra cứu 6 ký tự.',
      '**Cán bộ đọc** qua một cửa riêng, `canbo-api.example.com`: phải đăng nhập, chỉ thấy hồ sơ mình được giao, và mỗi lần xem danh tính đều bị ghi nhật ký.'
    ] },
    { k: 'p', t: 'Hãy để ý: trong tám bước trên, **không có bước bảo vệ nào nằm ở trình duyệt**. Mọi lớp bảo vệ thật đều ở trên đường truyền (HTTPS) hoặc ở máy chủ. Trình duyệt thuộc về người dùng; máy chủ và đường truyền mới thuộc về bạn.' },
    { k: 'h', t: 'Ba mối đe doạ, ba chỗ chặn' },
    { k: 'p', t: 'Tệp hướng dẫn `CLAUDE.md` ở gốc dự án mở đầu bằng hai câu mà mọi quyết định kỹ thuật đều phải dựa vào:' },
    { k: 'luat', t: '**Tài sản cần bảo vệ nhất: danh tính người tố giác.**\n\n**Mô hình đe doạ:** (1) người ngoài đọc trộm danh tính · (2) **cán bộ tha hoá** tra danh tính hồ sơ mình không phụ trách · (3) spam/bot làm nghẽn kênh tiếp nhận.' },
    { k: 'bang', dau: ['Mối đe doạ', 'Chặn ở đâu', 'Bạn đã gặp ở'],
      dong: [
        ['Người ngoài đọc trộm', 'HTTPS niêm phong đường truyền; danh tính mã hoá trong cơ sở dữ liệu; không bao giờ đặt số điện thoại lên URL', '[[4]], [[6]]'],
        ['Cán bộ tha hoá', 'Máy chủ cán bộ kiểm quyền theo vai và khu vực (trả **403**, không chỉ ẩn nút), ghi nhật ký mỗi lần xem danh tính', '[[5]], [[7]]'],
        ['Spam, bot', 'Máy chủ công khai đếm số lần gửi theo IP thật (`req.ip`), quá ngưỡng thì trả **429**', '[[3]], [[5]]']
      ] },
    { k: 'p', t: 'Mối đe doạ thứ hai đáng để nghĩ lâu hơn cả. Nó đến từ **bên trong**: một người có tài khoản hợp lệ, đăng nhập đúng cách, nhưng tò mò hoặc có ý xấu. HTTPS không giúp gì ở đây, vì người đó đi qua cửa chính. Chỉ có kiểm quyền ở máy chủ, cộng với nhật ký không xoá được, mới chặn và lần ra được. Phần 8 và phần 10 sẽ quay lại chuyện này rất kỹ.' },
    { k: 'h', t: 'Bản đồ các phần tiếp theo' },
    { k: 'bang', dau: ['Phần', 'Bạn sẽ làm được', 'Trạm liên quan'],
      dong: [
        ['2 · Đồ nghề ([[9]]–[[14]])', 'Cài công cụ, dùng dòng lệnh, lưu lịch sử bằng Git', 'Mọi trạm'],
        ['3 · HTML ([[15]]–[[21]])', 'Viết trang Gửi phản ánh bằng HTML', '1'],
        ['4 · CSS ([[22]]–[[26]])', 'Trình bày trang cho mọi cỡ màn hình', '1'],
        ['5 · JavaScript ([[27]]–[[37]])', 'Biến, hàm, mảng, chuỗi; tự sinh mã tra cứu, bộ lọc tin rác', '1, 4'],
        ['6 · JS trên trang ([[38]]–[[45]])', 'DOM, sự kiện, `fetch`, mất mạng vẫn gửi được', '1'],
        ['7 · TypeScript và React ([[46]]–[[55]])', 'Đọc và viết giao diện thật của dự án', '1, 7'],
        ['8 · Node.js và Express ([[56]]–[[66]])', 'Máy chủ, API, middleware, giới hạn tần suất, JWT', '4, 7'],
        ['9 · MySQL ([[67]]–[[74]])', 'Bảng, truy vấn, câu lệnh có tham số, đếm atomic', '6'],
        ['10 · Hệ thống thật ([[75]]–[[90]])', 'Băm, mã hoá, chống người máy và tin rác, mã SMS, nhật ký, triển khai', '2, 3, 5']
      ] },
    { k: 'meo', t: 'Cách ôn hiệu quả nhất là **tự nhớ lại trước khi xem lại**. Đóng trang này, lấy một tờ giấy, vẽ bảy trạm và viết dưới mỗi trạm một câu. Chỗ nào bạn ngập ngừng chính là chỗ cần mở lại bài cũ. Đọc lại mười lần không bằng tự kể lại một lần.' },
    { k: 'h', t: 'Tự kiểm từ vựng' },
    { k: 'p', t: 'Thử giải thích mỗi từ dưới đây bằng **một câu** của riêng bạn. Từ nào chưa nói được, mở lại ngày tương ứng, hoặc tra trong Từ điển của trang.' },
    { k: 'ds', t: [
      '**Dữ liệu** ([[2]]): bit, byte, Unicode, UTF-8, JSON',
      '**Mạng** ([[3]], [[4]]): địa chỉ IP, cổng, gói tin, DNS, tên miền, URL',
      '**Trao đổi** ([[5]]): HTTP, yêu cầu, phản hồi, phương thức, mã trạng thái, tiêu đề',
      '**An toàn** ([[6]]): HTTPS, TLS, chứng chỉ, CA, HSTS',
      '**Trình duyệt** ([[7]]): HTML, CSS, JavaScript, DOM, DevTools'
    ] }
  ],
  lam: [
    { k: 'thu', id: '8t', loai: 'js',
      de: 'Bài tổng hợp 1: soạn một lá thư như trình duyệt sẽ soạn. Với địa chỉ và lá thư trong mã mẫu, hãy in ra lần lượt **năm dòng**:\n\n1. `true` nếu địa chỉ dùng HTTPS ([[6]]).\n2. Tên máy chủ: phần mà người ở giữa **vẫn thấy** dù có HTTPS ([[4]]).\n3. Đường dẫn: phần mà HTTPS **che đi**.\n4. Số **ký tự** của chuỗi JSON tạo từ lá thư ([[5]]).\n5. Số **byte** UTF-8 của chuỗi JSON đó, tức con số sẽ nằm trong `Content-Length` ([[2]]).',
      mau: ma`
        const diaChi = 'https://api.example.com/api/submissions';
        const thu = { loai: 'to-giac', noi_dung: 'Có người lạ hay đứng trước cổng trường lúc tan học.', an_danh: true };
        const u = new URL(diaChi);
        const chuoi = JSON.stringify(thu);
        // in năm dòng
      `,
      giai: ma`
        const diaChi = 'https://api.example.com/api/submissions';
        const thu = { loai: 'to-giac', noi_dung: 'Có người lạ hay đứng trước cổng trường lúc tan học.', an_danh: true };
        const u = new URL(diaChi);
        const chuoi = JSON.stringify(thu);
        console.log(u.protocol === 'https:');
        console.log(u.hostname);
        console.log(u.pathname);
        console.log(chuoi.length);
        console.log(new TextEncoder().encode(chuoi).length);
      `,
      giai_thich: 'Năm dòng là `true`, `api.example.com`, `/api/submissions`, `98` và `118`. Hai mươi byte chênh lệch đến từ các chữ có dấu. Người ở giữa thấy tên máy chủ và đoán được lá thư dài khoảng 118 byte, nhưng không biết đường dẫn hay nội dung.',
      goi_y: ['Dòng 1 như [[6]]: `u.protocol === \'https:\'`.', 'Dòng 2 và 3: `u.hostname`, `u.pathname`.', 'Dòng 4: `chuoi.length`. Dòng 5: `new TextEncoder().encode(chuoi).length` như ở [[2]].'],
      kiem: [{ log: 'true' }, { log: 'api.example.com' }, { log: '/api/submissions' }, { log: '98' }, { log: '118' }, { log_so: 5 }] },
    { k: 'thu', id: '8t2', loai: 'js',
      de: 'Bài tổng hợp 2: đi trọn một vòng với máy chủ tập. Hãy:\n\n1. Gửi lá thư trong mã mẫu bằng `POST /api/submissions`, in mã trạng thái.\n2. Lấy `ma_tra_cuu` trong thư trả lời, rồi tra cứu bằng `GET /api/tra-cuu/` + mã đó. In mã trạng thái và giá trị `trang_thai` của hồ sơ.\n3. Tra một mã không tồn tại, `ZZZ999`, và in mã trạng thái.',
      mau: ma`
        const thu = { loai: 'gop-y', noi_dung: 'Nên lắp thêm đèn ở đầu hẻm 12.', an_danh: true };
        const gui = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(thu)
        });
        // 1. in mã trạng thái
        // 2. đọc thân, tra cứu bằng mã vừa nhận
        // 3. tra mã ZZZ999
      `,
      giai: ma`
        const thu = { loai: 'gop-y', noi_dung: 'Nên lắp thêm đèn ở đầu hẻm 12.', an_danh: true };
        const gui = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(thu)
        });
        console.log(gui.status);
        const ketQua = await gui.json();
        const tra = await fetch('/api/tra-cuu/' + ketQua.ma_tra_cuu);
        console.log(tra.status);
        const hoSo = await tra.json();
        console.log(hoSo.trang_thai);
        const khongCo = await fetch('/api/tra-cuu/ZZZ999');
        console.log(khongCo.status);
      `,
      giai_thich: 'Bốn dòng là `201`, `200`, `moi` và `404`. Mã tra cứu là chiếc chìa duy nhất người dân cần giữ: không cần tên, không cần số điện thoại vẫn theo dõi được hồ sơ. Vì vậy ở phần 10 bạn sẽ thấy dự án làm mã này đủ ngẫu nhiên để không ai đoán được mã của người khác.',
      goi_y: ['Đọc thân: `const ketQua = await gui.json();`', 'Ghép đường dẫn: `\'/api/tra-cuu/\' + ketQua.ma_tra_cuu`', 'Hồ sơ trả về là JSON; đọc `.trang_thai` sau khi gọi `.json()`.'],
      kiem: [{ log: '201' }, { log: '200' }, { log: 'moi' }, { log: '404' }] },
    { k: 'may', tieu: 'Tìm bốn trạm trên một trang thật', buoc: [
      'Chọn một trang dịch vụ công hoặc trang ngân hàng bạn hay dùng. Ghi lại tên miền của nó.',
      '**Trạm DNS**: mở cửa sổ dòng lệnh, gõ `nslookup` + tên miền đó ([[4]]). Ghi lại địa chỉ IP nhận được.',
      '**Trạm HTTPS**: mở trang, bấm biểu tượng bên trái thanh địa chỉ, xem chứng chỉ do ai cấp và hết hạn ngày nào ([[6]]).',
      '**Trạm HTTP**: bấm F12, tab **Network**, tải lại trang. Tìm yêu cầu đầu tiên: phương thức gì, mã trạng thái bao nhiêu ([[5]])?',
      '**Trạm trình duyệt**: tab **Elements**, tìm thẻ `<title>` của trang và một nút bấm bất kỳ ([[7]]).',
      'Viết bốn phát hiện của bạn vào ô ghi chép của ngày hôm nay.'
    ] },
    { k: 'tu-luan', id: '8-ke-lai', de: 'Kể lại hành trình một lá thư tố giác cho một người **không biết gì về máy tính**, dài 8–12 câu, không dùng thuật ngữ nào mà bạn không giải thích kèm. Bài phải nhắc tới: tên miền được đổi ra địa chỉ, HTTPS, việc máy chủ kiểm lại, việc mã hoá danh tính, và mã tra cứu.',
      goi_y: 'Chấm theo ý, mỗi ý một điểm: (1) DNS đổi tên miền ra địa chỉ IP, như tra danh bạ; (2) HTTPS niêm phong, người ở giữa không đọc được nội dung, nhưng vẫn biết tên miền; (3) chứng chỉ chứng minh đúng máy chủ thật; (4) lá thư là chữ gói dạng JSON gửi bằng POST; (5) máy chủ kiểm lại mọi thứ vì không tin trình duyệt; (6) chống gửi dồn dập (429); (7) danh tính được mã hoá trước khi cất; (8) người dân nhận mã tra cứu thay cho tên tuổi; (9) cán bộ đọc qua cửa riêng, có kiểm quyền và nhật ký. Trừ điểm nếu dùng thuật ngữ không giải thích, hoặc nói ổ khoá nghĩa là trang đáng tin.' }
  ],
  kiem: [
    { id: '8a', hoi: 'Khi người dân mở trang lần đầu, thứ tự nào đúng?', chon: ['Tải HTML → hỏi DNS → bắt tay HTTPS', 'Hỏi DNS ra địa chỉ IP → bắt tay HTTPS → gửi GET lấy HTML → dựng DOM', 'Bắt tay HTTPS → hỏi DNS → dựng DOM → tải HTML', 'Dựng DOM → hỏi DNS → tải CSS → bắt tay HTTPS'], dung: 1, giai: 'Phải biết địa chỉ IP mới kết nối được; phải có đường hầm an toàn mới gửi yêu cầu; phải có HTML mới dựng được cây DOM.' },
    { id: '8b', hoi: 'Thân JSON của một lá thư có 52 ký tự, trong đó nhiều chữ tiếng Việt có dấu. Tiêu đề `Content-Length` sẽ thế nào?', chon: ['Lớn hơn 52, vì nó đếm byte UTF-8 và chữ có dấu tốn 2–3 byte', 'Đúng bằng 52, vì nó đếm ký tự', 'Nhỏ hơn 52, vì thân đã được nén', 'Bằng 0, vì yêu cầu POST không cần độ dài'], dung: 0, giai: '`Content-Length` đếm byte. Chữ không dấu tốn 1 byte, chữ có dấu tốn 2–3 byte, nên số byte lớn hơn số ký tự.' },
    { id: '8c', hoi: 'Kẻ gian dựng trang giả `hopthu-congan.example.net`, có cả ổ khoá trên thanh địa chỉ. Điều gì giúp người dân nhận ra?', chon: ['Trang giả không thể có ổ khoá, nên chắc chắn đây là trang thật', 'Màu sắc trang giả luôn khác trang thật', 'Trang giả tải chậm hơn', 'Tên miền gốc khác với tên miền đơn vị đã công bố chính thức'], dung: 3, giai: 'Ổ khoá chỉ nói đường truyền tới tên miền đó được mã hoá. Thứ không giả được là tên miền gốc, đọc từ phải sang trái như ở Ngày 4.' },
    { id: '8d', hoi: 'Một người bấm Gửi năm lần liên tiếp và nhận mã `429`. Nghĩa là gì?', chon: ['Máy chủ bị hỏng', 'Thiếu nội dung', 'Gửi quá nhiều lần trong thời gian ngắn; chờ một lát rồi gửi lại', 'Chưa đăng nhập'], dung: 2, giai: '429 Too Many Requests là lớp chống spam. Máy chủ thường kèm tiêu đề `Retry-After` cho biết cần chờ bao lâu.' },
    { id: '8e', hoi: 'Lớp chống spam đếm số lần gửi theo IP. Vì sao phải lấy IP từ `req.ip` (đã cấu hình `trust proxy`) chứ không đọc tiêu đề `X-Forwarded-For` mà yêu cầu mang theo?', chon: ['Vì người gửi tự viết được tiêu đề đó, ghi IP giả để mỗi lần trông như một người khác', 'Vì `req.ip` nhanh hơn', 'Vì `X-Forwarded-For` chỉ có trên điện thoại', 'Vì tiêu đề đó đã bị HTTPS mã hoá'], dung: 0, giai: 'Phần người gửi tự điền thì giả được. Đọc nhầm chỗ là mọi giới hạn chống spam bị vô hiệu chỉ bằng một dòng tiêu đề.' },
    { id: '8f', hoi: 'Nginx của dự án mở cổng nào để nhận kết nối HTTPS từ Internet?', chon: ['80', '443', '3306', '4000'], dung: 1, giai: '443 là cổng mặc định của HTTPS. Cổng 80 chỉ dùng để chuyển người dùng sang HTTPS. 3306 là MySQL, 4000 là máy chủ công khai chạy bằng Node; hai cổng này chỉ nghe trên chính máy chủ, không mở ra Internet.' },
    { id: '8g', hoi: 'Trạm nào chặn được mối đe doạ “cán bộ tha hoá tra danh tính hồ sơ mình không phụ trách”?', chon: ['HTTPS trên đường truyền', 'Ẩn nút “Xem danh tính” trên giao diện cán bộ', 'Chứng chỉ Let’s Encrypt', 'Máy chủ cán bộ kiểm quyền theo vai và khu vực, ghi nhật ký mỗi lần xem'], dung: 3, giai: 'Người này đi qua cửa chính với tài khoản hợp lệ, nên HTTPS và chứng chỉ không giúp gì; ẩn nút thì gửi thẳng yêu cầu là qua. Chỉ máy chủ kiểm quyền và nhật ký mới chặn và lần ra được.' },
    { id: '8h', hoi: 'Trong bản thử “Tắt từng lớp”, khi JavaScript bị tắt và người dùng bấm Gửi với ô trống, điều gì xảy ra trên trang thật?', chon: ['Trình duyệt vẫn tự chặn vì đã có CSS', 'Máy chủ không nhận được gì', 'Không còn gì kiểm ở trình duyệt; yêu cầu đi thẳng tới máy chủ, và máy chủ phải tự từ chối', 'Trang báo lỗi và tải lại'], dung: 2, giai: 'Tắt JavaScript là mất lớp kiểm ở trình duyệt. Đó là lý do máy chủ luôn kiểm lại: luật “Kiểm ở backend, luôn luôn”.' }
  ],
  them: [
    { k: 'thu', id: '8u', loai: 'js', cao: true,
      de: 'Thử thách: đọc một yêu cầu HTTP thô như máy chủ đọc. Chuỗi `yeuCau` trong mã mẫu chính là chữ đi trên đường truyền ([[5]]): phần đầu và thân cách nhau bởi một dòng trống, tức hai ký tự xuống dòng liền nhau `\'\\n\\n\'`. Hãy in ra bốn dòng: **phương thức**, **đường dẫn**, giá trị của tiêu đề **Host**, và **loại** tin trong thân.\n\nGợi ý cách đi: cắt theo `\'\\n\\n\'` để tách phần đầu và thân; cắt phần đầu theo `\'\\n\'` thành từng dòng; cắt dòng đầu theo dấu cách. Thân là JSON: `JSON.parse(chuoi)` biến chuỗi JSON thành đối tượng.',
      mau: ma`
        const yeuCau = 'POST /api/submissions HTTP/1.1\nHost: api.example.com\nContent-Type: application/json\n\n{"loai":"gop-y","noi_dung":"Nên lắp thêm đèn ở đầu hẻm 12.","an_danh":true}';
        // in phương thức, đường dẫn, Host, loại tin
      `,
      giai: ma`
        const yeuCau = 'POST /api/submissions HTTP/1.1\nHost: api.example.com\nContent-Type: application/json\n\n{"loai":"gop-y","noi_dung":"Nên lắp thêm đèn ở đầu hẻm 12.","an_danh":true}';
        const phan = yeuCau.split('\n\n');
        const dong = phan[0].split('\n');
        const dongDau = dong[0].split(' ');
        console.log(dongDau[0]);
        console.log(dongDau[1]);
        console.log(dong[1].split(': ')[1]);
        console.log(JSON.parse(phan[1]).loai);
      `,
      giai_thich: 'Bốn dòng là `POST`, `/api/submissions`, `api.example.com` và `gop-y`. Thư viện Express làm đúng những việc này cho bạn (và cẩn thận hơn nhiều), rồi đưa kết quả vào `req.method`, `req.path`, `req.headers` và `req.body`. Bạn sẽ gặp lại chúng ở [[57]].',
      goi_y: ['`const phan = yeuCau.split(\'\\n\\n\');` cho hai phần: `phan[0]` là đầu, `phan[1]` là thân.', '`const dong = phan[0].split(\'\\n\');` rồi `dong[0].split(\' \')` cho `[\'POST\', \'/api/submissions\', \'HTTP/1.1\']`.', 'Dòng Host là `dong[1]`; cắt theo `\': \'` rồi lấy phần `[1]`.', 'Loại tin: `JSON.parse(phan[1]).loai`.'],
      kiem: [{ log: 'POST' }, { log: '/api/submissions' }, { log: 'api.example.com' }, { log: 'gop-y' }, { log_so: 4 }, { ma_co: 'JSON.parse' }, { ma_co: 'split' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Web hoạt động thế nào', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works', loai: 'doc' },
      { ten: 'Chuyện gì xảy ra khi bạn gõ một địa chỉ web và bấm Enter (tiếng Anh, rất chi tiết)', url: 'https://github.com/alex/what-happens-when', loai: 'bai' },
      { ten: 'Tìm video: “điều gì xảy ra khi gõ địa chỉ web”', url: 'https://www.youtube.com/results?search_query=%C4%91i%E1%BB%81u+g%C3%AC+x%E1%BA%A3y+ra+khi+g%C3%B5+%C4%91%E1%BB%8Ba+ch%E1%BB%89+web', loai: 'video' }
    ] }
  ]
};
