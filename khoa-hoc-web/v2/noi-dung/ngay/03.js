'use strict';
const { ma } = require('../../cong-cu');
module.exports = {
  n: 3,
  muc_tieu: [
    'Hiểu Internet là mạng của các mạng, dữ liệu đi thành từng gói nhỏ',
    'Đọc được một địa chỉ IP (IPv4 và IPv6) và biết vì sao nhiều người có thể dùng chung một IP',
    'Phân biệt máy khách (client) và máy chủ (server), biết cổng (port) là gì',
    'Biết vì sao dự án chỉ tin `req.ip`, không tin IP do người gửi tự khai'
  ],
  hoc: [
    { k: 'p', t: 'Hôm qua ta thấy mọi thứ trong máy đều là byte. Hôm nay các byte đó **rời khỏi máy**: từ điện thoại người dân, qua Internet, tới máy chủ của đơn vị. Muốn tới đúng nơi, mỗi máy cần một địa chỉ, giống như mỗi nhà cần số nhà để người đưa thư tìm.' },
    { k: 'h', t: 'Internet là mạng của các mạng' },
    { k: 'p', t: 'Một **mạng** là vài máy nối với nhau, ví dụ các máy trong một nhà cùng dùng một cục phát Wi-Fi. Cục phát đó là một **bộ định tuyến** (router). Nhà mạng (Viettel, VNPT, FPT…) nối hàng triệu bộ định tuyến như vậy với nhau, rồi nối sang nhà mạng nước khác. **Internet** chính là mạng khổng lồ ghép từ các mạng nhỏ đó.' },
    { k: 'p', t: 'Dữ liệu không đi thành một khối lớn. Nó được cắt thành nhiều **gói** (packet) nhỏ, mỗi gói khoảng vài trăm tới hơn một nghìn byte, trên mỗi gói ghi địa chỉ người gửi và người nhận. Mỗi bộ định tuyến trên đường nhìn địa chỉ rồi chuyển gói sang bộ kế tiếp gần đích hơn, như các bưu cục chuyển thư. Tới nơi, máy nhận ráp các gói lại theo đúng thứ tự.' },
    { k: 'h', t: 'Địa chỉ IP' },
    { k: 'p', t: 'Địa chỉ của một máy trên Internet gọi là **địa chỉ IP**. Loại phổ biến lâu đời là **IPv4**, gồm 4 số cách nhau bằng dấu chấm, ví dụ `203.0.113.10`. Mỗi số từ 0 tới 255. Nghe quen không? Đúng vậy: mỗi số là **một byte**, nên một địa chỉ IPv4 là 4 byte. Cả thế giới chỉ có khoảng 4,3 tỉ địa chỉ IPv4, ít hơn số thiết bị đang dùng.' },
    { k: 'p', t: 'Vì thiếu địa chỉ nên người ta làm hai việc. Một: tạo **IPv6**, địa chỉ dài 16 byte, viết bằng chữ số hệ 16, ví dụ `2001:db8::7`. Số lượng nhiều tới mức mỗi điện thoại được cấp cả một dải. Hai: cho **nhiều máy dùng chung một IP**. Các máy trong nhà bạn có địa chỉ “nội bộ” như `192.168.1.7`, chỉ có nghĩa bên trong nhà. Khi ra Internet, cục phát Wi-Fi đổi tất cả về **một** địa chỉ công khai của nhà bạn. Cả một quán cà phê, một cơ quan, đôi khi cả nghìn thuê bao 4G có thể chung một IP công khai.' },
    { k: 'meo', t: 'Các địa chỉ trong bài như `203.0.113.10`, `198.51.100.7`, `2001:db8::7` thuộc những dải **dành riêng để làm ví dụ**: không máy thật nào dùng. Khi viết tài liệu hay bài kiểm thử, hãy dùng các dải này thay cho IP của người thật.' },
    { k: 'h', t: 'Máy khách, máy chủ và cổng' },
    { k: 'p', t: 'Máy **khách** (client) là máy chủ động hỏi, ví dụ trình duyệt trên điện thoại người dân. Máy **chủ** (server) là máy luôn bật, ngồi **chờ** câu hỏi và trả lời. “Máy chủ” là một vai trò chứ không phải một loại máy đặc biệt: khi bạn chạy `npm run dev` ở Ngày 11, chính laptop của bạn trở thành máy chủ.' },
    { k: 'p', t: 'Một máy có thể chạy nhiều chương trình máy chủ cùng lúc. Để thư tới đúng chương trình, địa chỉ còn kèm một **cổng** (port), là một con số từ 1 tới 65535. Nếu IP là số nhà thì cổng là số phòng trong nhà.' },
    { k: 'bang', dau: ['Cổng', 'Thường dùng cho', 'Trong dự án của bạn'],
      dong: [
        ['80', 'Web không mã hoá (HTTP)', 'Chỉ để chuyển hướng sang 443'],
        ['443', 'Web có mã hoá (HTTPS)', 'Cổng người dân thực sự vào'],
        ['3000', 'Máy chủ thử của giao diện', '`npm run dev` ở thư mục gốc'],
        ['4000', 'Máy chủ thử của backend', '`cd server && npm run dev`'],
        ['3306', 'MySQL', 'Không bao giờ được mở ra Internet']
      ] },
    { k: 'h', t: 'Máy chủ thấy được gì về người gửi?' },
    { k: 'p', t: 'Mỗi lần trình duyệt kết nối tới, máy chủ **thấy địa chỉ IP** của bên kết nối. Đây là thông tin nhạy cảm với một hệ thống nhận tố giác: IP có thể giúp lần ra một gia đình, một cơ quan. Vì vậy dự án của bạn dùng IP để **đếm** (chặn một máy gửi dồn dập) nhưng khi lưu thì lưu **bản băm** của nó, một dạng “dấu vân tay” một chiều mà Ngày 76 sẽ học kỹ.' },
    { k: 'p', t: 'Còn một bẫy nữa. Trước máy chủ Express thường có một máy trung gian (Nginx hay proxy của nhà cung cấp). Với Express, người kết nối trực tiếp lại là máy trung gian đó. Máy trung gian ghi IP thật của người dân vào một **dòng tiêu đề** tên `X-Forwarded-For`. Nhưng người gửi cũng có thể **tự viết** dòng tiêu đề này với IP bất kỳ.' },
    { k: 'luat', t: '“IP chỉ lấy từ `req.ip` (đã qua `trust proxy`). Không bao giờ tin header client tự đặt.”\n\nHàm `layIpThat` trong `server/src/lib/helpers.js` có ghi lại bài học này: trước đây nhiều chỗ lấy phần tử đầu của `X-Forwarded-For`, tức đúng phần người gửi tự điền. Chỉ cần thêm một dòng tiêu đề là giả được IP bất kỳ, và mọi giới hạn chống spam bị vô hiệu. Cách đúng là đặt `app.set(\'trust proxy\', 1)` để Express chỉ tin đúng một lớp trung gian, rồi đọc `req.ip`.' },
    { k: 'du-an', t: 'Cũng trong tệp đó, hàm `khoaIp` gom các địa chỉ IPv6 của cùng một thuê bao về một khoá chung. Lý do: điện thoại dùng IPv6 có thể tự đổi địa chỉ trong dải của mình sau mỗi lần kết nối. Nếu đếm theo từng địa chỉ, một máy chỉ cần đổi địa chỉ là thoát mọi giới hạn. Đây là ví dụ điển hình: hiểu mạng chạy thế nào thì mới viết được lớp bảo vệ đúng.' }
  ],
  lam: [
    { k: 'thu', id: '3t', loai: 'js',
      de: 'Một địa chỉ IPv4 là chuỗi chữ. Lệnh `.split(\'.\')` cắt chuỗi tại mỗi dấu chấm và trả về một **danh sách** các phần. `phan.length` là số phần, `phan[0]` là phần đầu tiên (máy đếm từ 0).\n\nHoàn thành mã để in ra: **số phần** của địa chỉ, rồi **phần cuối cùng** của địa chỉ.',
      mau: ma`
        const ip = '203.0.113.10';
        const phan = ip.split('.');
        console.log(phan[0]);   // in "203": phần đầu tiên
        // in số phần
        // in phần cuối cùng (vị trí thứ mấy, đếm từ 0?)
      `,
      giai: ma`
        const ip = '203.0.113.10';
        const phan = ip.split('.');
        console.log(phan.length);
        console.log(phan[3]);
      `,
      giai_thich: 'Có 4 phần, đánh số 0, 1, 2, 3. Phần cuối là `phan[3]`. Cách viết không phụ thuộc số phần là `phan[phan.length - 1]`.',
      goi_y: ['Số phần: `phan.length`.', 'Bốn phần được đánh số 0, 1, 2, 3.', 'Phần cuối: `console.log(phan[3]);`'],
      kiem: [{ log: '4' }, { log: '10', bao: 'Chưa thấy phần cuối “10”.' }] },
    { k: 'thu', id: '3t2', loai: 'js',
      de: 'Vì sao thế giới thiếu địa chỉ IPv4? Một địa chỉ có 4 byte, mỗi byte 256 giá trị. In ra **tổng số địa chỉ IPv4** bằng một phép tính. Trong JavaScript, `256 ** 4` nghĩa là 256 mũ 4.\n\nSau đó in thêm số địa chỉ IPv6: 16 byte, tức `256 ** 16`. Kết quả sẽ hiện dạng `3.4e+38`: số 34 kèm 37 chữ số 0 phía sau.',
      mau: ma`
        // in số địa chỉ IPv4
        // in số địa chỉ IPv6
      `,
      giai: ma`
        console.log(256 ** 4);
        console.log(256 ** 16);
      `,
      goi_y: ['`console.log(256 ** 4);`', 'Dòng hai tương tự với số mũ 16.'],
      kiem: [{ log: '4294967296', bao: 'Chưa thấy 4294967296 (khoảng 4,3 tỉ).' }, { log_co: 'e+38' }] },
    { k: 'may', tieu: 'Xem địa chỉ của chính máy bạn', buoc: [
      'Mở cửa sổ dòng lệnh. Windows: bấm phím Windows, gõ `cmd`, Enter. macOS: mở ứng dụng **Terminal**. (Ngày 10 sẽ học kỹ dòng lệnh, hôm nay chỉ gõ thử.)',
      'Gõ `ipconfig` (Windows) hoặc `ifconfig` (macOS), Enter. Tìm dòng có địa chỉ dạng `192.168.x.x` hoặc `10.x.x.x`: đó là địa chỉ **nội bộ** của máy bạn trong nhà.',
      'Trên trình duyệt, tìm Google “what is my ip”. Con số hiện ra là địa chỉ **công khai** mà cả nhà bạn dùng chung. So với số ở bước 2: chúng khác nhau.',
      'Gõ `ping example.com` (macOS: thêm `-c 4` ở cuối). Bạn thấy IP của máy chủ example.com và thời gian mỗi gói đi về, tính bằng mili giây. Nhấn Ctrl + C để dừng nếu nó chạy mãi.'
    ] },
    { k: 'tu-luan', id: '3-ip', de: 'Một quán cà phê có 30 khách dùng chung Wi-Fi. Máy chủ chặn mỗi IP được gửi tối đa 3 phản ánh mỗi phút. Chuyện gì xảy ra với khách thứ tư muốn gửi trong cùng phút đó? Vì sao dự án không thể chỉ dựa vào giới hạn theo IP?',
      goi_y: 'Ý cần có: 30 khách chung một IP công khai nên bị tính chung một bộ đếm; khách thứ tư bị từ chối oan (thường là mã 429); kẻ xấu lại có thể đổi IP (4G, IPv6) để lách. Vì vậy giới hạn theo IP chỉ là một lớp, cần thêm lớp khác (xác minh người thật, giới hạn theo số điện thoại...). Chấm theo ý, không cần thuật ngữ.' }
  ],
  kiem: [
    { id: '3a', hoi: 'Vì sao mỗi số trong địa chỉ IPv4 như `203.0.113.10` chỉ nằm trong khoảng 0–255?', chon: ['Vì luật quốc tế quy định như vậy cho dễ nhớ', 'Vì mỗi số là một byte, và một byte có 256 giá trị', 'Vì máy tính chỉ đếm được tới 255', 'Vì có đúng 255 nhà mạng trên thế giới'], dung: 1, giai: 'IPv4 dài 4 byte. Mỗi số là một byte, ghi được 256 giá trị từ 0 tới 255.' },
    { id: '3b', hoi: 'Trên cùng một máy, giao diện chạy thử ở cổng 3000, backend ở cổng 4000. Cổng (port) dùng để làm gì?', chon: ['Mã hoá dữ liệu trên đường truyền', 'Chỉ đúng chương trình nhận dữ liệu trong một máy', 'Đo tốc độ mạng', 'Phân biệt máy tính bàn với điện thoại'], dung: 1, giai: 'IP chỉ tới máy, cổng chỉ tới chương trình đang chờ trong máy đó, như số phòng trong một toà nhà.' },
    { id: '3c', hoi: 'Một yêu cầu gửi tới có dòng tiêu đề `X-Forwarded-For: 1.2.3.4` do chính người gửi tự viết. Dự án nên lấy IP của người gửi từ đâu?', chon: ['Từ `req.ip`, với `trust proxy` đặt đúng số lớp trung gian', 'Từ phần tử đầu tiên của `X-Forwarded-For`', 'Hỏi người gửi nhập IP vào biểu mẫu', 'Từ phần tử nào cũng được vì chúng giống nhau'], dung: 0, giai: 'Phần đầu của `X-Forwarded-For` là phần người gửi tự điền nên giả được. Luật dự án: IP chỉ lấy từ `req.ip` (đã qua `trust proxy`).' },
    { id: '3d', hoi: 'Vì sao dự án lưu **bản băm** của IP thay vì IP gốc?', chon: ['Vì bản băm ngắn hơn nên tiết kiệm ổ cứng', 'Vì MySQL không lưu được dấu chấm trong IP', 'Để vẫn so sánh, đếm được mà không giữ thông tin có thể lần ra người gửi', 'Vì luật bắt buộc mọi dữ liệu phải băm'], dung: 2, giai: 'Bản băm cho phép đếm “cùng một máy” mà không cất IP thật, bớt nguy cơ lần ra người tố giác nếu dữ liệu bị lộ.' }
  ],
  them: [
    { k: 'thu', id: '3u', loai: 'js', cao: true,
      de: 'Thử thách: địa chỉ nội bộ trong nhà hay cơ quan thường bắt đầu bằng `192.168.` hoặc `10.`. Lệnh `chuoi.startsWith(\'abc\')` cho `true` nếu chuỗi bắt đầu bằng `abc`.\n\nIn ra hai dòng: `192.168.1.7` có phải địa chỉ nội bộ không, và `203.0.113.10` có phải không. Dùng `startsWith` và dấu `||` (nghĩa là “hoặc”).',
      mau: ma`
        const a = '192.168.1.7';
        const b = '203.0.113.10';
        // in: a có phải địa chỉ nội bộ?
        // in: b có phải địa chỉ nội bộ?
      `,
      giai: ma`
        const a = '192.168.1.7';
        const b = '203.0.113.10';
        console.log(a.startsWith('192.168.') || a.startsWith('10.'));
        console.log(b.startsWith('192.168.') || b.startsWith('10.'));
      `,
      giai_thich: '`||` cho `true` nếu **ít nhất một** vế đúng. Lưu ý dấu chấm cuối trong `\'10.\'`: thiếu nó thì `\'100.20.30.40\'` cũng bị coi là nội bộ.',
      goi_y: ['Mỗi dòng có dạng `console.log(x.startsWith(\'192.168.\') || x.startsWith(\'10.\'));`'],
      kiem: [{ log: 'true' }, { log: 'false' }, { log_so: 2 }, { ma_co: 'startsWith' }] },
    { k: 'lien-ket', t: [
      { ten: 'MDN: Internet hoạt động thế nào (tiếng Anh)', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work', loai: 'doc' },
      { ten: 'MDN: Địa chỉ IP (thuật ngữ)', url: 'https://developer.mozilla.org/en-US/docs/Glossary/IP_Address', loai: 'doc' },
      { ten: 'Tìm video: “Internet hoạt động như thế nào”', url: 'https://www.youtube.com/results?search_query=internet+ho%E1%BA%A1t+%C4%91%E1%BB%99ng+nh%C6%B0+th%E1%BA%BF+n%C3%A0o', loai: 'video' }
    ] }
  ]
};
